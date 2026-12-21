"use client"

// Members with their balance (mobile MembersTab). The web has a remove button where the app uses a long press.
import { Trash2 } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { netByCurrency, orderCurrencies } from '@/lib/balances';
import { formatCurrencyCompact, intlLocale } from '@/utils/currency';
import { MemberAvatar } from './member-avatar';
import type { GroupExpense, GroupParticipant, PaymentConfirmation } from './types';

interface Props {
  participants: GroupParticipant[];
  expenses: GroupExpense[];
  payments: PaymentConfirmation[];
  meId: string | undefined;
  /** Show the "no account" badge and note (not in guest mode, where nobody has an account). */
  showUnregistered: boolean;
  preferredCurrency: string;
  /** Missing when the group is closed. */
  onRemove?: (p: GroupParticipant) => void;
  /** Invite a member without an account to take over their place. Missing for guests and closed groups. */
  onInvite?: (p: GroupParticipant) => void;
}

export function MembersTab({ participants, expenses, payments, meId, showUnregistered, preferredCurrency, onRemove, onInvite }: Props) {
  const { t, language } = useTranslation();
  const locale = intlLocale(language);

  return (
    <div>
      <ul className="flex flex-col gap-2.5">
        {participants.map(p => {
          const isMe = p.id === meId;
          const ghost = showUnregistered && !p.user_id;
          const net = orderCurrencies(netByCurrency(expenses, p.id, payments), preferredCurrency);
          return (
            <li key={p.id} className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
              <MemberAvatar name={p.display_name} you={isMe} dashed={ghost} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-bold">{p.display_name}</p>
                  {isMe && <span className="rounded-lg bg-accent px-2 py-0.5 text-[11px] font-bold text-warning-foreground">{t('group.you')}</span>}
                  {ghost && <span className="rounded-lg bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">{t('group.unregistered')}</span>}
                </div>
                {ghost && onInvite && (
                  <button type="button" onClick={() => onInvite(p)} className="mt-0.5 text-[13px] font-bold text-link hover:underline">
                    {t('group.invite_member')}
                  </button>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end">
                {net.map(([cur, v]) => (
                  <span key={cur} className={`text-sm font-extrabold ${v > 0 ? 'text-positive' : 'text-destructive'}`}>
                    {v > 0 ? '+' : '−'}{formatCurrencyCompact(Math.abs(v), cur, locale)}
                  </span>
                ))}
              </div>
              {!isMe && onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(p)}
                  aria-label={`${t('common.delete')}: ${p.display_name}`}
                  className="rounded-lg p-2 text-muted-foreground opacity-60 transition hover:bg-danger-light hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {showUnregistered && <p className="mt-3 px-0.5 text-[13px] leading-5 text-muted-foreground">{t('group.unregistered_note')}</p>}
    </div>
  );
}
