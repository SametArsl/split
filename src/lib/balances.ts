// What? Who owes whom in a group, per currency. A copy of fairsplit-mobile utils/balances.ts.
// Why? Both apps must show the same numbers. Confirmed payments count, which is the same rule as the database's
// participant_balances view; the old web page ignored payments and could disagree with the app.
import { calculateSplit, type SplitResult } from '@/utils/calculateSplit';
import { DEFAULT_CURRENCY } from '@/lib/currencies';

/** A payment between two members. Only confirmed ones change balances. Amount in cents. */
export interface BalancePayment {
  from_participant_id: string;
  to_participant_id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface BalanceExpense {
  payer_id: string;
  /** Amount in cents. */
  amount: number;
  currency?: string | null;
  splits?: { participant_id: string; amount_owed: number }[] | null;
}

/**
 * Net balance of one participant per currency, in cents.
 * Positive = the group owes them, negative = they owe the group. Currencies are never mixed.
 * Confirmed payments count: paying someone back raises your balance, receiving a payment lowers theirs.
 */
export function netByCurrency(
  expenses: BalanceExpense[],
  participantId: string,
  payments: BalancePayment[] = [],
): Record<string, number> {
  const net: Record<string, number> = {};
  for (const p of payments) {
    if (p.status !== 'confirmed') continue;
    if (p.from_participant_id === participantId) net[p.currency] = (net[p.currency] ?? 0) + p.amount;
    if (p.to_participant_id === participantId) net[p.currency] = (net[p.currency] ?? 0) - p.amount;
  }
  for (const e of expenses) {
    const cur = e.currency ?? DEFAULT_CURRENCY;
    if (e.payer_id === participantId) net[cur] = (net[cur] ?? 0) + e.amount;
    for (const s of e.splits ?? []) {
      if (s.participant_id === participantId) net[cur] = (net[cur] ?? 0) - s.amount_owed;
    }
  }
  return net;
}

/** Total spent per currency, in cents. */
export function totalsByCurrency(expenses: { amount: number; currency?: string | null }[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const e of expenses) {
    const cur = e.currency ?? DEFAULT_CURRENCY;
    totals[cur] = (totals[cur] ?? 0) + e.amount;
  }
  return totals;
}

/** Who pays whom to settle up, computed separately for every currency. */
export function settlementsByCurrency(
  participantIds: string[],
  expenses: BalanceExpense[],
  payments: BalancePayment[] = [],
): Record<string, SplitResult[]> {
  const currencies = new Set(expenses.map(e => e.currency ?? DEFAULT_CURRENCY));
  const out: Record<string, SplitResult[]> = {};
  for (const cur of currencies) {
    const ofCurrency = expenses.filter(e => (e.currency ?? DEFAULT_CURRENCY) === cur);
    const paymentsOfCurrency = payments.filter(p => p.currency === cur);
    const settlements = calculateSplit(
      participantIds.map(id => ({ participantId: id, netBalance: netByCurrency(ofCurrency, id, paymentsOfCurrency)[cur] ?? 0 })),
    );
    if (settlements.length > 0) out[cur] = settlements;
  }
  return out;
}

/** Orders per-currency amounts with the preferred currency first, then by size. Drops zeros. */
export function orderCurrencies(amounts: Record<string, number>, preferred: string): [string, number][] {
  const entries = Object.entries(amounts).filter(([, v]) => v !== 0);
  entries.sort(([a, av], [b, bv]) => (a === preferred ? -1 : b === preferred ? 1 : Math.abs(bv) - Math.abs(av)));
  return entries;
}

/**
 * Splits an amount evenly in whole cents. The leftover cents go to the first participants,
 * so the shares always add up to the total. Returns cents.
 */
export function splitEvenlyCents(totalCents: number, participantIds: string[]): { participantId: string; amountOwed: number }[] {
  const n = participantIds.length;
  if (n === 0) return [];
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  return participantIds.map((participantId, i) => ({ participantId, amountOwed: base + (i < remainder ? 1 : 0) }));
}

export type Period = 'month' | '3months' | 'year' | 'all';

/** Start of a period, or null for "all". Months are calendar months, so "this month" starts on the 1st. */
export function periodStart(period: Period, now: Date = new Date()): Date | null {
  switch (period) {
    case 'month': return new Date(now.getFullYear(), now.getMonth(), 1);
    case '3months': return new Date(now.getFullYear(), now.getMonth() - 2, 1);
    case 'year': return new Date(now.getFullYear(), 0, 1);
    case 'all': return null;
  }
}

/** Sums `amount` by a key (category, group, …) for one currency, largest first. */
export function sumBy<T extends { amount: number; currency: string }>(
  items: T[],
  currency: string,
  key: (item: T) => string,
): { key: string; amount: number }[] {
  const totals: Record<string, number> = {};
  for (const item of items) {
    if (item.currency !== currency) continue;
    const k = key(item);
    totals[k] = (totals[k] ?? 0) + item.amount;
  }
  return Object.entries(totals)
    .map(([k, amount]) => ({ key: k, amount }))
    .sort((a, b) => b.amount - a.amount);
}
