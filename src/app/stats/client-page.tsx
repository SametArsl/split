"use client"

// Statistics, like the mobile Analytics tab: the person's own spending by category and by group, per period and currency.
import { useMemo, useState } from 'react';
import { BarChart3, Loader2 } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useTranslation } from '@/context/language-context';
import { DonutChart } from '@/components/donut-chart';
import { useMySpending } from '@/hooks/use-my-spending';
import { periodStart, sumBy, type Period } from '@/lib/balances';
import { currencySymbol } from '@/lib/currencies';
import { usePreferences } from '@/store/preferences';
import { formatCurrencyCompact, intlLocale } from '@/utils/currency';
import { cn } from '@/lib/utils';

const PERIODS: { key: Period; labelKey: string }[] = [
  { key: 'month', labelKey: 'analytics.this_month' },
  { key: '3months', labelKey: 'analytics.three_months' },
  { key: 'year', labelKey: 'analytics.year' },
  { key: 'all', labelKey: 'analytics.all' },
];

const MAX_SLICES = 4;

export default function StatsClientPage({ userId }: { userId: string | null }) {
  const { t, language } = useTranslation();
  const locale = intlLocale(language);
  const { resolvedTheme } = useTheme();
  const defaultCurrency = usePreferences(s => s.defaultCurrency);
  const { data, isLoading } = useMySpending(userId);
  const [period, setPeriod] = useState<Period>('month');
  const [picked, setPicked] = useState<string | null>(null);

  // Same slice colours as the mobile app: yellow, green, blue, then a soft grey for the rest.
  const palette = resolvedTheme === 'dark' ? ['#FCC451', '#61B697', '#7F9CBB', '#C3CEDC'] : ['#FCC451', '#61B697', '#6F8CAB', '#B7C3D2'];

  const items = useMemo(() => {
    const from = periodStart(period);
    return (data?.items ?? []).filter(i => !from || new Date(i.createdAt) >= from);
  }, [data, period]);

  const currencies = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const i of items) totals[i.currency] = (totals[i.currency] ?? 0) + i.amount;
    return Object.entries(totals)
      .sort((a, b) => (a[0] === defaultCurrency ? -1 : b[0] === defaultCurrency ? 1 : b[1] - a[1]))
      .map(([c]) => c);
  }, [items, defaultCurrency]);

  const currency = picked && currencies.includes(picked) ? picked : currencies[0] ?? defaultCurrency;
  const byCategory = sumBy(items, currency, i => i.category);
  const byGroup = sumBy(items, currency, i => i.groupId).slice(0, 5);
  const total = byCategory.reduce((s, c) => s + c.amount, 0);
  const maxGroup = byGroup[0]?.amount ?? 1;
  const money = (cents: number) => formatCurrencyCompact(cents, currency, locale);

  // Largest categories get their own slice; the rest share the last one.
  const head = byCategory.length > MAX_SLICES ? byCategory.slice(0, MAX_SLICES - 1) : byCategory;
  const tailAmount = byCategory.length > MAX_SLICES ? byCategory.slice(MAX_SLICES - 1).reduce((s, c) => s + c.amount, 0) : 0;
  const slices = [
    ...head.map((c, i) => ({ label: t(`categories.${c.key}`), amount: c.amount, color: palette[i] })),
    ...(tailAmount > 0 ? [{ label: t('analytics.others'), amount: tailAmount, color: palette[MAX_SLICES - 1] }] : []),
  ];

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{t('analytics.title')}</h1>
        {currencies.length > 1 && (
          <select
            aria-label={t('forms.currency')}
            value={currency}
            onChange={e => setPicked(e.target.value)}
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-bold"
          >
            {currencies.map(c => <option key={c} value={c}>{currencySymbol(c)} {c}</option>)}
          </select>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {PERIODS.map(p => (
          <button
            key={p.key}
            type="button"
            aria-pressed={p.key === period}
            onClick={() => setPeriod(p.key)}
            className={cn(
              'h-9 rounded-full border px-4 text-sm font-semibold',
              p.key === period ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground',
            )}
          >
            {t(p.labelKey)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Loader2 className="mx-auto mt-10 h-8 w-8 animate-spin text-muted-foreground" />
      ) : total === 0 ? (
        <div className="flex flex-col items-center gap-3.5 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent">
            <BarChart3 className="h-7 w-7 text-warning-foreground" />
          </div>
          <p className="text-[15px] text-muted-foreground">{t('analytics.empty')}</p>
        </div>
      ) : (
        <>
          <h2 className="mt-2 text-base font-extrabold">{t('analytics.by_category')}</h2>
          <section className="flex flex-col items-center gap-5 rounded-3xl border border-border bg-card p-5 sm:flex-row">
            <DonutChart slices={slices.map(s => ({ value: s.amount, color: s.color }))} caption={t('analytics.total')} centerText={money(total)} />
            <ul className="flex w-full flex-1 flex-col gap-3">
              {slices.map(s => (
                <li key={s.label} className="flex items-center gap-3">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{s.label}</p>
                    <p className="truncate text-xs text-muted-foreground">{money(s.amount)}</p>
                  </div>
                  <span className="text-sm font-extrabold">{Math.round((s.amount / total) * 100)}%</span>
                </li>
              ))}
            </ul>
          </section>

          <h2 className="mt-2 text-base font-extrabold">{t('analytics.by_group')}</h2>
          <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5">
            {byGroup.map(g => (
              <div key={g.key}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-bold">{data?.groups[g.key] ?? ''}</p>
                  <p className="shrink-0 text-sm font-extrabold">{money(g.amount)}</p>
                </div>
                <div className="h-2 rounded-full bg-input-background">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max((g.amount / maxGroup) * 100, 2)}%` }} />
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
