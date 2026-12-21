"use client"

// What? Reading and changing one group, for signed-in people (Supabase) and guests (this browser's storage).
// Why? The same calls as the mobile app's hooks (useGroups, usePaymentConfirmations, useGroupInvite), so both apps
// change the data the same way and the database's rules (RLS and the RPCs) decide who may do what.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase-client';
import { guestStorage } from '@/lib/guest-storage';
import { splitEvenlyCents } from '@/lib/balances';
import type { GroupExpense, GroupInfo, GroupParticipant, PaymentConfirmation } from '@/components/group/types';

let client: ReturnType<typeof createClient> | null = null;
const supabase = () => (client ??= createClient());

export interface GroupData {
  group: GroupInfo;
  participants: GroupParticipant[];
  expenses: GroupExpense[];
}

const groupKey = (groupId: string) => ['group', groupId] as const;
const paymentsKey = (groupId: string) => ['payments', groupId] as const;

export function useGroupData(groupId: string, isGuest: boolean) {
  return useQuery({
    queryKey: groupKey(groupId),
    queryFn: async (): Promise<GroupData | null> => {
      if (isGuest) {
        const g = guestStorage.getGroup(groupId);
        if (!g) return null;
        return {
          group: { id: g.id, name: g.name, currency: g.currency, created_at: g.created_at },
          participants: g.participants,
          expenses: g.expenses,
        };
      }
      const db = supabase();
      const [groupRes, participantsRes, expensesRes] = await Promise.all([
        db.from('groups').select('*').eq('id', groupId).maybeSingle(),
        db.from('participants').select('id, display_name, user_id').eq('group_id', groupId).order('created_at', { ascending: true }),
        db.from('expenses').select('*, splits:expense_splits(participant_id, amount_owed)').eq('group_id', groupId).order('created_at', { ascending: false }),
      ]);
      if (groupRes.error) throw groupRes.error;
      if (!groupRes.data) return null;
      if (participantsRes.error) throw participantsRes.error;
      if (expensesRes.error) throw expensesRes.error;
      return {
        group: groupRes.data as GroupInfo,
        participants: (participantsRes.data ?? []) as GroupParticipant[],
        expenses: ((expensesRes.data ?? []) as GroupExpense[]).map(e => ({ ...e, splits: e.splits ?? [] })),
      };
    },
  });
}

export function usePayments(groupId: string, isGuest: boolean) {
  return useQuery({
    queryKey: paymentsKey(groupId),
    queryFn: async (): Promise<PaymentConfirmation[]> => {
      if (isGuest) return guestStorage.getPayments(groupId);
      const { data, error } = await supabase()
        .from('payment_confirmations')
        .select('id, group_id, from_participant_id, to_participant_id, amount, currency, status, resolved_at')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as PaymentConfirmation[];
    },
  });
}

export interface ExpenseInput {
  description: string;
  amountCents: number;
  currency: string;
  category: string;
  payerId: string;
  /** Who shares the cost; split evenly in whole cents. */
  splitIds: string[];
}

/** Every change to a group. Each one refreshes the group (and payments where they change). */
export function useGroupActions(groupId: string, isGuest: boolean) {
  const qc = useQueryClient();
  const refreshGroup = () => qc.invalidateQueries({ queryKey: groupKey(groupId) });
  const refreshPayments = () => qc.invalidateQueries({ queryKey: paymentsKey(groupId) });
  const refreshGroups = () => qc.invalidateQueries({ queryKey: ['groups'] });

  const addMember = useMutation({
    mutationFn: async (name: string) => {
      if (isGuest) return void guestStorage.addParticipant(groupId, name);
      const { error } = await supabase().from('participants').insert({ group_id: groupId, display_name: name });
      if (error) throw error;
    },
    onSuccess: refreshGroup,
  });

  const removeMember = useMutation({
    mutationFn: async (participantId: string) => {
      if (isGuest) return guestStorage.removeParticipant(groupId, participantId);
      const db = supabase();
      const { data: paid } = await db.from('expenses').select('id').eq('payer_id', participantId).limit(1);
      if (paid?.length) throw new Error('errors.delete_participant_has_expenses');
      const { data: shares } = await db.from('expense_splits').select('id').eq('participant_id', participantId).limit(1);
      if (shares?.length) throw new Error('errors.delete_participant_has_splits');
      const { error } = await db.from('participants').delete().eq('id', participantId).eq('group_id', groupId);
      if (error) throw error;
    },
    onSuccess: refreshGroup,
  });

  const saveExpense = useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: ExpenseInput }) => {
      const shares = splitEvenlyCents(input.amountCents, input.splitIds);
      if (isGuest) {
        const fields = {
          description: input.description,
          amount: input.amountCents,
          currency: input.currency,
          category: input.category,
          payer_id: input.payerId,
          splits: shares.map(s => ({ participant_id: s.participantId, amount_owed: s.amountOwed })),
        };
        if (id) guestStorage.updateExpense(groupId, id, fields);
        else guestStorage.addExpense(groupId, fields);
        return;
      }
      const db = supabase();
      const fields = {
        description: input.description,
        amount: input.amountCents,
        currency: input.currency,
        category: input.category,
        payer_id: input.payerId,
      };
      let expenseId = id;
      if (id) {
        const { error } = await db.from('expenses').update(fields).eq('id', id).eq('group_id', groupId);
        if (error) throw error;
        const { error: clearError } = await db.from('expense_splits').delete().eq('expense_id', id);
        if (clearError) throw clearError;
      } else {
        const { data, error } = await db.from('expenses').insert({ ...fields, group_id: groupId }).select('id').single();
        if (error) throw error;
        expenseId = data.id as string;
      }
      if (shares.length > 0) {
        const { error } = await db.from('expense_splits').insert(
          shares.map(s => ({ expense_id: expenseId, participant_id: s.participantId, amount_owed: s.amountOwed })),
        );
        if (error) throw error;
      }
    },
    onSuccess: refreshGroup,
  });

  const deleteExpense = useMutation({
    mutationFn: async (expenseId: string) => {
      if (isGuest) return guestStorage.deleteExpense(groupId, expenseId);
      const { error } = await supabase().from('expenses').delete().eq('id', expenseId).eq('group_id', groupId);
      if (error) throw error;
    },
    onSuccess: refreshGroup,
  });

  const deleteGroup = useMutation({
    mutationFn: async () => {
      if (isGuest) return void guestStorage.deleteGroup(groupId);
      const { error, count } = await supabase().from('groups').delete({ count: 'exact' }).eq('id', groupId);
      if (error) throw error;
      // RLS hides a delete that is not allowed: nothing is removed and no error comes back.
      if (count === 0) throw new Error('errors.not_allowed');
    },
    onSuccess: refreshGroups,
  });

  /** Closes or reopens the group (creator only). Reopening can fail with group_limit. */
  const setArchived = useMutation({
    mutationFn: async (archived: boolean) => {
      const { error } = await supabase().rpc('set_group_archived', { p_group: groupId, p_archived: archived });
      if (error) throw error;
    },
    onSuccess: () => {
      refreshGroup();
      refreshGroups();
    },
  });

  const markPaid = useMutation({
    mutationFn: async (p: { from: string; to: string; amount: number; currency: string }) => {
      if (isGuest) {
        return guestStorage.addPayment(groupId, { from_participant_id: p.from, to_participant_id: p.to, amount: p.amount, currency: p.currency });
      }
      const { error } = await supabase().rpc('mark_payment_paid', {
        p_group: groupId, p_from: p.from, p_to: p.to, p_amount: p.amount, p_currency: p.currency,
      });
      if (error) throw error;
    },
    onSettled: refreshPayments,
  });

  const paymentAction = (rpc: 'confirm_payment' | 'reject_payment' | 'cancel_payment') =>
    async (paymentId: string) => {
      if (isGuest) {
        if (rpc === 'cancel_payment') guestStorage.cancelPayment(groupId, paymentId);
        else guestStorage.resolvePayment(groupId, paymentId, rpc === 'confirm_payment' ? 'confirmed' : 'rejected');
        return;
      }
      const { error } = await supabase().rpc(rpc, { p_id: paymentId });
      if (error) throw error;
    };

  // Even a refused action (someone else answered first) is worth a refresh, so the page shows the real state.
  const confirmPayment = useMutation({ mutationFn: paymentAction('confirm_payment'), onSettled: refreshPayments });
  const rejectPayment = useMutation({ mutationFn: paymentAction('reject_payment'), onSettled: refreshPayments });
  const cancelPayment = useMutation({ mutationFn: paymentAction('cancel_payment'), onSettled: refreshPayments });

  return {
    addMember, removeMember, saveExpense, deleteExpense, deleteGroup, setArchived,
    markPaid, confirmPayment, rejectPayment, cancelPayment,
  };
}

// ─── Invites ────────────────────────────────────────────────────────────────

/** The newest usable invite of the group (or of one unregistered member when `claimParticipantId` is given). */
export function useActiveInvite(groupId: string, claimParticipantId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['share-token', groupId, claimParticipantId],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from('group_share_tokens')
        .select('token, use_count, max_uses, claim_participant_id')
        .eq('group_id', groupId)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      const usable = (data ?? []).filter(r => r.use_count < r.max_uses);
      const match = claimParticipantId
        ? usable.find(r => r.claim_participant_id === claimParticipantId)
        : usable.find(r => r.claim_participant_id === null);
      return (match?.token as string | undefined) ?? null;
    },
  });
}

/**
 * Creates an invite. Without a member it is the group link (up to 20 people, 7 days; the previous link stops
 * working). With one, the link is single-use and whoever opens it takes over that unregistered member.
 */
export function useCreateInvite(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (claimParticipantId: string | null) => {
      const { data, error } = await supabase().rpc('create_invite_token', {
        p_group: groupId,
        p_claim_participant: claimParticipantId,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['share-token', groupId] }),
  });
}

/** Joins the group an invite belongs to (or takes over an unregistered member) and returns the group id. */
export async function joinGroupByToken(token: string): Promise<string> {
  const { data, error } = await supabase().rpc('join_group_by_token', { p_token: token });
  if (error) throw error;
  return data as string;
}
