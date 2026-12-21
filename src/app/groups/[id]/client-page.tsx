"use client"

// What? One group: expenses, balances with payments, and members, the same screen as the mobile app
// (fairsplit-mobile app/groups/[id].tsx).
// Why? The web page used to compute debts without payments and could show different numbers than the app.
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, QrCode, UserPlus } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { confirmAction } from '@/components/ui/confirm-dialog';
import { GroupHeader, type MenuItem } from '@/components/group/group-header';
import { ExpensesTab } from '@/components/group/expenses-tab';
import { BalancesTab } from '@/components/group/balances-tab';
import { MembersTab } from '@/components/group/members-tab';
import { ExpenseDialog } from '@/components/group/expense-dialog';
import { MemberDialog } from '@/components/group/member-dialog';
import { InviteDialog } from '@/components/group/invite-dialog';
import type { GroupExpense, GroupParticipant, GroupTab } from '@/components/group/types';
import { useGroupActions, useGroupData, usePayments, type ExpenseInput } from '@/hooks/use-group';
import { netByCurrency, orderCurrencies, settlementsByCurrency, totalsByCurrency } from '@/lib/balances';
import { DEFAULT_CURRENCY } from '@/lib/currencies';
import { thrownErrorKey } from '@/lib/errors';

export default function GroupClientPage({ groupId, userId }: { groupId: string; userId: string | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const isGuest = !userId;

  const { data, isLoading, error } = useGroupData(groupId, isGuest);
  const paymentsQuery = usePayments(groupId, isGuest);
  const actions = useGroupActions(groupId, isGuest);

  const [tab, setTab] = useState<GroupTab>('expenses');
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editing, setEditing] = useState<GroupExpense | null>(null);
  const [memberOpen, setMemberOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [claim, setClaim] = useState<GroupParticipant | null>(null);

  const showError = (e: unknown, fallbackKey: string) => toast.error(t(thrownErrorKey(e, fallbackKey)));

  if (isLoading) {
    return <Loader2 className="mx-auto mt-24 h-8 w-8 animate-spin text-muted-foreground" />;
  }

  if (error || !data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="text-lg">{t('group.not_found')}</p>
        <Button asChild variant="outline"><Link href="/groups">{t('common.back')}</Link></Button>
      </div>
    );
  }

  const { group, participants, expenses } = data;
  const payments = paymentsQuery.data ?? [];
  const meId = isGuest
    ? participants.find(p => p.id === 'guest-me')?.id
    : participants.find(p => p.user_id === userId)?.id;
  const preferredCurrency = group.currency || DEFAULT_CURRENCY;

  // Closing is for groups on the server only; guest groups are deleted instead.
  const isCreator = !isGuest && group.created_by === userId;
  const isClosed = !isGuest && !!group.archived_at;

  // Same rule as the database: yourself, or a member without an account. Guest mode is one person tracking everyone.
  const canActAs = (participantId: string) =>
    isGuest || participantId === meId || !participants.find(p => p.id === participantId)?.user_id;
  const { markPaid, confirmPayment, rejectPayment, cancelPayment } = actions;
  const paymentBusy = markPaid.isPending || confirmPayment.isPending || rejectPayment.isPending || cancelPayment.isPending;
  const onPaymentError = { onError: (e: unknown) => showError(e, 'errors.payment_error') };

  const totals = totalsByCurrency(expenses);
  const myNet = meId ? netByCurrency(expenses, meId, payments) : null;
  const settlements = settlementsByCurrency(participants.map(p => p.id), expenses, payments);
  const currencyOrder = orderCurrencies(totals, preferredCurrency).map(([cur]) => cur);

  const openAdd = () => {
    setEditing(null);
    setExpenseOpen(true);
  };

  const saveExpense = (input: ExpenseInput) =>
    actions.saveExpense.mutate(
      { id: editing?.id, input },
      { onSuccess: () => setExpenseOpen(false), onError: e => showError(e, 'errors.expense_save_error') },
    );

  const deleteExpense = async () => {
    if (!editing) return;
    const ok = await confirmAction({ title: t('common.confirm_delete'), description: editing.description, confirmLabel: t('common.delete'), destructive: true });
    if (!ok) return;
    actions.deleteExpense.mutate(editing.id, {
      onSuccess: () => setExpenseOpen(false),
      onError: e => showError(e, 'errors.db_error_expense_delete'),
    });
  };

  const addMember = (name: string) =>
    actions.addMember.mutate(name, {
      onSuccess: () => setMemberOpen(false),
      onError: e => showError(e, 'errors.add_member_error'),
    });

  const removeMember = async (p: GroupParticipant) => {
    const ok = await confirmAction({ title: p.display_name, confirmLabel: t('common.delete'), destructive: true });
    if (ok) actions.removeMember.mutate(p.id, { onError: e => showError(e, 'errors.db_error_member_delete') });
  };

  const openInvite = (member: GroupParticipant | null) => {
    setClaim(member);
    setInviteOpen(true);
  };

  const deleteGroup = async () => {
    const ok = await confirmAction({ title: t('common.confirm_delete_group'), confirmLabel: t('common.delete'), destructive: true });
    if (!ok) return;
    actions.deleteGroup.mutate(undefined, {
      onSuccess: () => router.replace('/groups'),
      onError: e => showError(e, 'errors.group_delete_error'),
    });
  };

  const toggleClosed = async () => {
    const closing = !isClosed;
    const ok = await confirmAction({
      title: t(closing ? 'group.close_title' : 'group.reopen_title'),
      description: t(closing ? 'group.close_desc' : 'group.reopen_desc'),
      confirmLabel: t(closing ? 'group.close_group' : 'group.reopen_group'),
    });
    if (ok) actions.setArchived.mutate(closing, { onError: e => showError(e, 'errors.group_close_error') });
  };

  const menu: MenuItem[] = [
    ...(isGuest || isClosed ? [] : [{ label: t('group.invite'), onSelect: () => openInvite(null) }]),
    ...(isCreator ? [{ label: t(isClosed ? 'group.reopen_group' : 'group.close_group'), onSelect: toggleClosed }] : []),
    { label: t('group.delete_group'), onSelect: deleteGroup, destructive: true },
  ];

  const actionBar = isClosed ? null
    : tab === 'expenses' ? (
      <Button className="h-12 w-full rounded-2xl text-base font-bold" onClick={openAdd}>
        <Plus className="h-5 w-5" /> {t('group.add_expense')}
      </Button>
    ) : tab === 'members' ? (
      <div className="flex flex-col gap-2.5 sm:flex-row">
        {!isGuest && (
          <Button className="h-12 flex-1 rounded-2xl text-base font-bold" onClick={() => openInvite(null)}>
            <QrCode className="h-5 w-5" /> {t('group.invite')}
          </Button>
        )}
        <Button variant={isGuest ? 'default' : 'secondary'} className="h-12 flex-1 rounded-2xl text-base font-bold" onClick={() => setMemberOpen(true)}>
          <UserPlus className="h-5 w-5" /> {t('group.add_member')}
        </Button>
      </div>
    ) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-28 pt-6">
      <GroupHeader
        name={group.name}
        memberCount={participants.length}
        currencies={currencyOrder.length > 0 ? currencyOrder : [preferredCurrency]}
        totals={totals}
        myNet={myNet}
        preferredCurrency={preferredCurrency}
        guest={isGuest}
        tab={tab}
        onTab={setTab}
        menu={menu}
      />

      {isClosed && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm leading-5 text-muted-foreground">{t('group.closed_banner')}</p>
          {isCreator && (
            <Button variant="secondary" className="h-10 rounded-xl" disabled={actions.setArchived.isPending} onClick={toggleClosed}>
              {t('group.reopen_group')}
            </Button>
          )}
        </div>
      )}

      {tab === 'expenses' && (
        <ExpensesTab
          expenses={expenses}
          participants={participants}
          meId={meId}
          onEdit={isClosed ? undefined : e => { setEditing(e); setExpenseOpen(true); }}
        />
      )}
      {tab === 'balances' && (
        <BalancesTab
          settlements={settlements}
          currencyOrder={currencyOrder}
          participants={participants}
          payments={payments}
          meId={meId}
          canActAs={canActAs}
          busy={paymentBusy}
          onMarkPaid={(s, currency) => markPaid.mutate({ from: s.from, to: s.to, amount: s.amount, currency }, onPaymentError)}
          onConfirm={id => confirmPayment.mutate(id, onPaymentError)}
          onReject={id => rejectPayment.mutate(id, onPaymentError)}
          onCancel={id => cancelPayment.mutate(id, onPaymentError)}
        />
      )}
      {tab === 'members' && (
        <MembersTab
          participants={participants}
          expenses={expenses}
          payments={payments}
          meId={meId}
          showUnregistered={!isGuest}
          preferredCurrency={preferredCurrency}
          onRemove={isClosed ? undefined : removeMember}
          onInvite={isGuest || isClosed ? undefined : p => openInvite(p)}
        />
      )}

      {actionBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pb-5 pt-3 backdrop-blur">
          <div className="mx-auto max-w-2xl">{actionBar}</div>
        </div>
      )}

      <ExpenseDialog
        open={expenseOpen}
        editing={editing}
        participants={participants}
        defaultPayerId={meId ?? participants[0]?.id ?? ''}
        defaultCurrency={currencyOrder[0] ?? preferredCurrency}
        saving={actions.saveExpense.isPending}
        onClose={() => setExpenseOpen(false)}
        onSubmit={saveExpense}
        onDelete={deleteExpense}
      />
      <MemberDialog
        open={memberOpen}
        showUnregisteredNote={!isGuest}
        saving={actions.addMember.isPending}
        onClose={() => setMemberOpen(false)}
        onSubmit={addMember}
      />
      {!isGuest && (
        <InviteDialog open={inviteOpen} groupId={groupId} groupName={group.name} claim={claim} onClose={() => setInviteOpen(false)} />
      )}
    </div>
  );
}
