"use client"

// The expense list (mobile ExpensesTab): what, who paid, when, and "you lent" or "your share".
import { Wallet } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { categoryIcon } from '@/lib/categories';
import { DEFAULT_CURRENCY } from '@/lib/currencies';
import { formatCurrencyCompact, intlLocale } from '@/utils/currency';
import type { GroupExpense, GroupParticipant } from './types';

interface Props {
  expenses: GroupExpense[];
  participants: GroupParticipant[];
  meId: string | undefined;
  /** Missing when the group is closed: expenses can't be changed then. */
  onEdit?: (expense: GroupExpense) => void;
}

export function ExpensesTab({ expenses, participants, meId, onEdit }: Props) {
  const { t, language } = useTranslation();
  const locale = intlLocale(language);

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3.5 py-10 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent">
          <Wallet className="h-7 w-7 text-warning-foreground" />
        </div>
        <p className="text-[15px] text-muted-foreground">{t('group_details.no_expenses')}</p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {expenses.map(e => {
        const cur = e.currency ?? DEFAULT_CURRENCY;
        const payer = participants.find(p => p.id === e.payer_id)?.display_name ?? '';
        const date = e.created_at ? new Date(e.created_at).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '';
        const myShare = e.splits.find(s => s.participant_id === meId)?.amount_owed;
        const iPaid = !!meId && e.payer_id === meId;
        // Paid it: show what is owed back to me. Otherwise: show my own share.
        const detail = !meId
          ? null
          : iPaid
            ? { label: t('group.you_lent'), amount: e.amount - (myShare ?? 0), className: 'text-positive' }
            : myShare !== undefined
              ? { label: t('group.your_share'), amount: myShare, className: 'text-destructive' }
              : null;
        const Icon = categoryIcon(e.category);
        const body = (
          <>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent">
              <Icon className="h-5 w-5 text-warning-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold">{e.description}</p>
              <p className="truncate text-[13px] text-muted-foreground">
                {[t('group.paid_by_name', { name: payer }), date].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="shrink-0 text-end">
              <p className="text-base font-extrabold">{formatCurrencyCompact(e.amount, cur, locale)}</p>
              {detail && detail.amount > 0 && (
                <p className={`text-xs font-semibold ${detail.className}`}>{detail.label} {formatCurrencyCompact(detail.amount, cur, locale)}</p>
              )}
            </div>
          </>
        );
        return (
          <li key={e.id}>
            {onEdit ? (
              <button
                type="button"
                onClick={() => onEdit(e)}
                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3.5 text-start transition-colors hover:bg-muted/60"
              >
                {body}
              </button>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
