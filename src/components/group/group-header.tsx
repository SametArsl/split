"use client"

// Back link, title, menu, the card with total spend and "my" balance, and the three tabs (as in the mobile GroupHeader).
import Link from 'next/link';
import { ArrowLeft, MoreHorizontal } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { orderCurrencies } from '@/lib/balances';
import { formatCurrencyCompact, intlLocale } from '@/utils/currency';
import { cn } from '@/lib/utils';
import type { GroupTab } from './types';

export interface MenuItem {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
}

interface Props {
  name: string;
  memberCount: number;
  currencies: string[];
  totals: Record<string, number>;
  /** The signed-in person's net balance per currency, or null when they are not a member. */
  myNet: Record<string, number> | null;
  preferredCurrency: string;
  guest: boolean;
  tab: GroupTab;
  onTab: (tab: GroupTab) => void;
  menu: MenuItem[];
}

const TABS: { key: GroupTab; labelKey: string }[] = [
  { key: 'expenses', labelKey: 'group.tab_expenses' },
  { key: 'balances', labelKey: 'group.tab_balances' },
  { key: 'members', labelKey: 'group.tab_members' },
];

export function GroupHeader({ name, memberCount, currencies, totals, myNet, preferredCurrency, guest, tab, onTab, menu }: Props) {
  const { t, language } = useTranslation();
  const locale = intlLocale(language);
  const total = orderCurrencies(totals, preferredCurrency);
  const mine = myNet ? orderCurrencies(myNet, preferredCurrency) : [];
  const main = mine[0];
  const owed = !!main && main[1] > 0;
  const normal = menu.filter(m => !m.destructive);
  const destructive = menu.filter(m => m.destructive);

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Link
          href="/groups"
          aria-label={t('common.back')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card hover:bg-muted"
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 truncate text-2xl font-extrabold tracking-tight">
            <span className="truncate">{name}</span>
            {guest && (
              <span className="shrink-0 rounded-full border border-warning-border bg-warning px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-warning-foreground">
                {t('web.guest_badge')}
              </span>
            )}
          </h1>
          <p className="truncate text-sm text-muted-foreground">
            {memberCount} {t('groups.members')}{currencies.length > 0 ? ` · ${currencies.join(' · ')}` : ''}
          </p>
        </div>
        {menu.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t('group.menu')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card hover:bg-muted"
            >
              <MoreHorizontal className="h-5 w-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48 rounded-xl">
              {normal.map(m => (
                <DropdownMenuItem key={m.label} onSelect={m.onSelect} className="cursor-pointer">{m.label}</DropdownMenuItem>
              ))}
              {normal.length > 0 && destructive.length > 0 && <DropdownMenuSeparator />}
              {destructive.map(m => (
                <DropdownMenuItem key={m.label} onSelect={m.onSelect} className="cursor-pointer text-destructive focus:text-destructive">
                  {m.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="mb-4 rounded-3xl border border-border bg-card p-5">
        <p className="text-sm font-semibold text-muted-foreground">{t('group.total_spent')}</p>
        <p className="mt-0.5 text-4xl font-extrabold tracking-tight">
          {total[0] ? formatCurrencyCompact(total[0][1], total[0][0], locale) : formatCurrencyCompact(0, preferredCurrency, locale)}
        </p>
        {total.slice(1).map(([cur, v]) => (
          <p key={cur} className="mt-0.5 text-[15px] font-bold text-muted-foreground">+ {formatCurrencyCompact(v, cur, locale)}</p>
        ))}
        {myNet && (
          <span
            className={cn(
              'mt-3.5 inline-block rounded-xl px-3 py-1.5 text-sm font-bold',
              !main ? 'bg-muted text-muted-foreground' : owed ? 'bg-positive-light text-positive' : 'bg-danger-light text-destructive',
            )}
          >
            {!main
              ? t('groups.settled')
              : `${owed ? t('groups.you_are_owed') : t('groups.you_owe')} ${formatCurrencyCompact(Math.abs(main[1]), main[0], locale)}`}
            {mine.length > 1 ? ` (+${mine.length - 1})` : ''}
          </span>
        )}
      </div>

      <div role="tablist" className="mb-4 flex rounded-2xl border border-border bg-input-background p-1">
        {TABS.map(({ key, labelKey }) => {
          const on = key === tab;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onTab(key)}
              className={cn(
                'h-10 flex-1 rounded-xl text-sm font-bold transition-colors',
                on ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t(labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
