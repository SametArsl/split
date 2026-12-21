"use client"

// Who pays whom, payment requests and settled payments (mobile BalancesTab).
// The payer taps "I paid", the receiver confirms or says it didn't arrive, and the payer can withdraw while it is open.
import { useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { Button } from '@/components/ui/button';
import { currencySymbol } from '@/lib/currencies';
import { formatCurrencyCompact, intlLocale } from '@/utils/currency';
import type { SplitResult } from '@/utils/calculateSplit';
import { MemberAvatar } from './member-avatar';
import type { GroupParticipant, PaymentConfirmation } from './types';
import { cn } from '@/lib/utils';

interface Props {
  /** Settlements per currency. Currencies are never mixed. */
  settlements: Record<string, SplitResult[]>;
  currencyOrder: string[];
  participants: GroupParticipant[];
  payments: PaymentConfirmation[];
  meId: string | undefined;
  /** Whether the person may act for this member: themselves, a member without an account, or anyone in guest mode. */
  canActAs: (participantId: string) => boolean;
  busy: boolean;
  onMarkPaid: (s: SplitResult, currency: string) => void;
  onConfirm: (paymentId: string) => void;
  onReject: (paymentId: string) => void;
  onCancel: (paymentId: string) => void;
}

/** A rejection stays visible to the payer for a few days, then disappears. */
const REJECTED_VISIBLE_MS = 3 * 24 * 3600 * 1000;

export function BalancesTab({ settlements, currencyOrder, participants, payments, meId, canActAs, busy, onMarkPaid, onConfirm, onReject, onCancel }: Props) {
  const { t, language } = useTranslation();
  const locale = intlLocale(language);
  const name = (id: string) => participants.find(p => p.id === id)?.display_name ?? '';
  const money = (cents: number, cur: string) => formatCurrencyCompact(cents, cur, locale);

  // Read the clock once when the tab opens; reading it during every render is impure.
  const [now] = useState(() => Date.now());
  const currencies = currencyOrder.filter(c => settlements[c]?.length);
  const pending = payments.filter(p => p.status === 'pending');
  const rejected = payments.filter(
    p => p.status === 'rejected' && canActAs(p.from_participant_id)
      && (!p.resolved_at || now - new Date(p.resolved_at).getTime() < REJECTED_VISIBLE_MS),
  );
  const confirmed = payments.filter(p => p.status === 'confirmed');
  const nothingToSettle = currencies.length === 0 && pending.length === 0;

  const amountClass = (receive: boolean, pay: boolean) => (receive ? 'text-positive' : pay ? 'text-destructive' : 'text-foreground');

  const allSettled = (
    <div className="flex flex-col items-center gap-3.5 py-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-positive-light">
        <Check className="h-8 w-8 text-positive" strokeWidth={2.6} />
      </div>
      <p className="text-[15px] text-muted-foreground">{t('group_details.no_debts')}</p>
    </div>
  );

  if (nothingToSettle && rejected.length === 0 && confirmed.length === 0) return <div className="py-4">{allSettled}</div>;

  const paymentCard = (p: PaymentConfirmation) => {
    const iReceive = !!meId && p.to_participant_id === meId;
    const iPay = !!meId && p.from_participant_id === meId;
    const mayAnswer = canActAs(p.to_participant_id);
    const mayWithdraw = canActAs(p.from_participant_id);
    const isRejected = p.status === 'rejected';
    return (
      <li key={p.id} className="rounded-2xl border border-border bg-card p-3.5">
        <div className="flex items-center gap-3">
          <MemberAvatar name={name(p.from_participant_id)} you={iPay} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold">{name(p.from_participant_id)} → {name(p.to_participant_id)}</p>
            <p className="text-[13px] text-muted-foreground">{isRejected ? t('group.rejected_note') : t('group.awaiting')}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className={cn('text-lg font-extrabold', amountClass(iReceive, iPay))}>{money(p.amount, p.currency)}</p>
            <span className={cn('rounded-lg px-2 py-0.5 text-[11px] font-bold', isRejected ? 'bg-danger-light text-destructive' : 'bg-accent text-warning-foreground')}>
              {isRejected ? t('group.rejected') : t('group.awaiting_short')}
            </span>
          </div>
        </div>
        {p.status === 'pending' && mayAnswer && (
          <div className="mt-3 flex gap-2.5">
            <Button className="h-11 flex-1 rounded-xl" disabled={busy} onClick={() => onConfirm(p.id)}>
              <Check className="h-4 w-4" /> {t('group.confirm_received')}
            </Button>
            <Button variant="secondary" className="h-11 rounded-xl" disabled={busy} onClick={() => onReject(p.id)}>
              {t('group.not_received')}
            </Button>
          </div>
        )}
        {p.status === 'pending' && !mayAnswer && mayWithdraw && (
          <Button variant="ghost" className="mt-3 h-11 w-full rounded-xl" disabled={busy} onClick={() => onCancel(p.id)}>
            {t('group.cancel_payment')}
          </Button>
        )}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {nothingToSettle && allSettled}

      {(pending.length > 0 || rejected.length > 0) && (
        <section>
          <h2 className="mb-2.5 px-0.5 text-sm font-extrabold">{t('group.payment_requests')}</h2>
          <ul className="flex flex-col gap-2.5">{[...pending, ...rejected].map(paymentCard)}</ul>
        </section>
      )}

      {currencies.map(cur => (
        <section key={cur}>
          <div className="mb-2.5 flex items-center justify-between px-0.5">
            <h2 className="text-sm font-extrabold">{currencySymbol(cur)} {cur}</h2>
            <span className="text-xs text-muted-foreground">{t('group.payments_count', { n: settlements[cur].length })}</span>
          </div>
          <ul className="flex flex-col gap-2.5">
            {settlements[cur].map(s => {
              const awaiting = pending.some(p => p.from_participant_id === s.from && p.to_participant_id === s.to && p.currency === cur);
              const iReceive = !!meId && s.to === meId;
              const iPay = !!meId && s.from === meId;
              const sub = iReceive
                ? t('group.will_pay_you', { name: name(s.from) })
                : iPay
                  ? t('group.you_pay', { name: name(s.to) })
                  : `${name(s.from)} ${t('group_details.pays_to')} ${name(s.to)}`;
              const canPay = !awaiting && canActAs(s.from);
              return (
                <li key={`${s.from}-${s.to}`} className="rounded-2xl border border-border bg-card p-3.5">
                  <div className="flex items-center gap-3">
                    <MemberAvatar name={name(s.from)} you={iPay} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold">{name(s.from)} → {name(s.to)}</p>
                      <p className="text-[13px] text-muted-foreground">{sub}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <p className={cn('text-lg font-extrabold', amountClass(iReceive, iPay))}>{money(s.amount, cur)}</p>
                      {awaiting && (
                        <span className="rounded-lg bg-accent px-2 py-0.5 text-[11px] font-bold text-warning-foreground">{t('group.awaiting_short')}</span>
                      )}
                    </div>
                  </div>
                  {canPay && (
                    <Button variant="secondary" className="mt-3 h-11 w-full rounded-xl" disabled={busy} onClick={() => onMarkPaid(s, cur)}>
                      <Check className="h-4 w-4" /> {t('group.i_paid')}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {confirmed.length > 0 && (
        <section>
          <h2 className="mb-2.5 px-0.5 text-sm font-extrabold">{t('group.settled_payments')}</h2>
          <ul className="flex flex-col gap-2">
            {confirmed.map(p => (
              <li key={p.id} className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3">
                <Check className="h-4 w-4 shrink-0 text-positive" strokeWidth={2.6} />
                <span className="flex-1 truncate text-sm font-semibold">{name(p.from_participant_id)} → {name(p.to_participant_id)}</span>
                <span className="text-sm font-bold text-muted-foreground">{money(p.amount, p.currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
