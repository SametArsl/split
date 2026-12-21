"use client"

// Add or edit an expense (mobile ExpenseForm): amount and currency, what for, category, who paid, who shares it.
import { useEffect, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CATEGORIES } from '@/lib/categories';
import { CURRENCIES, currencySymbol, DEFAULT_CURRENCY } from '@/lib/currencies';
import { formatCurrencyCompact, fromCents, intlLocale, toCents } from '@/utils/currency';
import { cn } from '@/lib/utils';
import { MemberAvatar } from './member-avatar';
import type { ExpenseInput } from '@/hooks/use-group';
import type { GroupExpense, GroupParticipant } from './types';

interface Props {
  open: boolean;
  editing: GroupExpense | null;
  participants: GroupParticipant[];
  defaultPayerId: string;
  defaultCurrency: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: ExpenseInput) => void;
  onDelete: () => void;
}

const DESCRIPTION_MAX = 50;

export function ExpenseDialog({ open, editing, participants, defaultPayerId, defaultCurrency, saving, onClose, onSubmit, onDelete }: Props) {
  const { t, language } = useTranslation();
  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [category, setCategory] = useState('other');
  const [payerId, setPayerId] = useState('');
  const [splitIds, setSplitIds] = useState<string[]>([]);

  // Reset whenever the dialog opens, for a new expense or a different one being edited.
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDescription(editing.description);
      setAmountText(String(fromCents(editing.amount)));
      setCurrency(editing.currency ?? DEFAULT_CURRENCY);
      setCategory(editing.category ?? 'other');
      setPayerId(editing.payer_id);
      setSplitIds(editing.splits.map(s => s.participant_id));
    } else {
      setDescription('');
      setAmountText('');
      setCurrency(defaultCurrency);
      setCategory('other');
      setPayerId(defaultPayerId);
      setSplitIds(participants.map(p => p.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  const amount = parseFloat(amountText.replace(',', '.'));
  const amountCents = Number.isFinite(amount) ? toCents(amount) : 0;
  const valid = description.trim().length > 0 && amountCents > 0 && !!payerId && splitIds.length > 0;
  const allSelected = splitIds.length === participants.length;
  const toggleSplit = (id: string) => setSplitIds(prev => (prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]));
  // An expense from before the 20 currencies may carry another code; keep it selectable.
  const currencyOptions = CURRENCIES.some(c => c.code === currency) ? CURRENCIES : [{ code: currency, symbol: currency }, ...CURRENCIES];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    onSubmit({ description: description.trim(), amountCents, currency, category, payerId, splitIds });
  };

  const chip = (on: boolean) => cn(
    'inline-flex h-10 max-w-full items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors',
    on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted',
  );

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? t('forms.editing') : t('group.add_expense')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="expense-amount" className="text-sm font-semibold text-muted-foreground">{t('forms.amount')}</label>
              <select
                aria-label={t('forms.currency')}
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="h-9 rounded-full border-0 bg-input-background px-3 text-sm font-bold"
              >
                {currencyOptions.map(c => <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>)}
              </select>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-muted-foreground">{currencySymbol(currency)}</span>
              <input
                id="expense-amount"
                inputMode="decimal"
                autoFocus={!editing}
                placeholder="0,00"
                value={amountText}
                onChange={e => setAmountText(e.target.value)}
                className="w-full bg-transparent text-4xl font-extrabold tracking-tight outline-none placeholder:text-placeholder"
              />
            </div>
            <div className="my-3 h-px bg-border" />
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="expense-description" className="shrink-0 text-sm font-semibold text-muted-foreground">{t('group.what_for')}</label>
              <input
                id="expense-description"
                maxLength={DESCRIPTION_MAX}
                placeholder={t('forms.expense_placeholder')}
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full bg-transparent text-end text-[15px] font-semibold outline-none placeholder:text-placeholder"
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-muted-foreground">{t('group.category')}</legend>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map(c => {
                const on = c.key === category;
                const Icon = c.icon;
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCategory(c.key)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-xs font-semibold transition-colors',
                      on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="w-full truncate text-center">{t(c.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-muted-foreground">{t('group.who_paid')}</legend>
            <div className="flex flex-wrap gap-2">
              {participants.map(p => (
                <button key={p.id} type="button" aria-pressed={p.id === payerId} onClick={() => setPayerId(p.id)} className={chip(p.id === payerId)}>
                  <MemberAvatar name={p.display_name} size={24} />
                  <span className="truncate">{p.display_name}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <div className="mb-2 flex items-center justify-between">
              <legend className="text-sm font-semibold text-muted-foreground">{t('forms.who_will_pay')}</legend>
              <button
                type="button"
                onClick={() => setSplitIds(allSelected ? [] : participants.map(p => p.id))}
                className="text-sm font-bold text-link hover:underline"
              >
                {allSelected ? t('group.clear_all') : t('common.select_all')}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {participants.map(p => {
                const on = splitIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleSplit(p.id)}
                    className={cn(
                      'inline-flex h-10 max-w-full items-center gap-1.5 rounded-full border-[1.5px] px-3 text-sm font-semibold transition-colors',
                      on ? 'border-positive bg-positive-light text-foreground' : 'border-border bg-input-background text-muted-foreground',
                    )}
                  >
                    {on && <Check className="h-4 w-4 text-positive" strokeWidth={3} />}
                    <span className="truncate">{p.display_name}</span>
                  </button>
                );
              })}
            </div>
            {valid && (
              <p className="mt-2 text-sm text-muted-foreground">
                {t('group.per_person', {
                  n: splitIds.length,
                  amount: formatCurrencyCompact(Math.round(amountCents / splitIds.length), currency, intlLocale(language)),
                })}
              </p>
            )}
          </fieldset>

          <div className="flex flex-col gap-2">
            <Button type="submit" className="h-12 rounded-2xl text-base font-bold" disabled={!valid || saving}>
              {saving ? t('forms.saving') : t('common.save')}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" className="h-11 rounded-2xl text-destructive hover:text-destructive" onClick={onDelete}>
                <Trash2 className="h-4 w-4" /> {t('common.delete')}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
