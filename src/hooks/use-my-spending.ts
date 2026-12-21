"use client"

// What? The person's own share of every expense across their groups (mobile hooks/useMySpending.ts).
// Why? Statistics show what the person spent, not what their groups spent.
import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase-client';
import { guestStorage } from '@/lib/guest-storage';
import { DEFAULT_CURRENCY } from '@/lib/currencies';

export interface MySpendingItem {
  groupId: string;
  /** The person's share in cents. */
  amount: number;
  currency: string;
  category: string;
  createdAt: string;
}

export interface MySpending {
  items: MySpendingItem[];
  groups: Record<string, string>;
}

export function useMySpending(userId: string | null) {
  return useQuery({
    queryKey: ['spending', userId ?? 'guest'],
    queryFn: async (): Promise<MySpending> => {
      if (!userId) {
        const groups = guestStorage.getGroups();
        const items: MySpendingItem[] = [];
        for (const g of groups) {
          for (const e of g.expenses) {
            const share = e.splits.find(s => s.participant_id === 'guest-me')?.amount_owed;
            if (share) items.push({ groupId: g.id, amount: share, currency: e.currency ?? DEFAULT_CURRENCY, category: e.category ?? 'other', createdAt: e.created_at });
          }
        }
        return { items, groups: Object.fromEntries(groups.map(g => [g.id, g.name])) };
      }

      const db = createClient();
      const [participantsRes, expensesRes, groupsRes] = await Promise.all([
        db.from('participants').select('id').eq('user_id', userId),
        db.from('expenses').select('group_id, currency, category, created_at, splits:expense_splits(participant_id, amount_owed)'),
        db.from('groups').select('id, name'),
      ]);
      if (participantsRes.error) throw participantsRes.error;
      if (expensesRes.error) throw expensesRes.error;
      if (groupsRes.error) throw groupsRes.error;

      const mine = new Set((participantsRes.data ?? []).map(p => p.id as string));
      const items: MySpendingItem[] = [];
      for (const e of expensesRes.data ?? []) {
        const share = ((e.splits ?? []) as { participant_id: string; amount_owed: number }[])
          .filter(s => mine.has(s.participant_id))
          .reduce((sum, s) => sum + s.amount_owed, 0);
        if (share > 0) items.push({ groupId: e.group_id, amount: share, currency: e.currency ?? DEFAULT_CURRENCY, category: e.category ?? 'other', createdAt: e.created_at });
      }
      return { items, groups: Object.fromEntries((groupsRes.data ?? []).map(g => [g.id as string, g.name as string])) };
    },
  });
}
