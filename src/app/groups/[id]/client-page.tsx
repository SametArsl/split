"use client"

// What? The Client Component for the group details page.
// Why? Needs React Hooks (useState for UI, Zustand for Modals) and event listeners which Server Components can't do.
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { useLanguage } from '@/context/language-context';
import { useUiStore } from '@/store/ui-store';
import { ExpenseForm } from '@/components/forms/ExpenseForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatCurrency, fromCents, intlLocale } from '@/utils/currency';
import { currencySymbol, DEFAULT_CURRENCY } from '@/lib/currencies';
import { calculateSplit, Balance } from '@/utils/calculateSplit';
import { addGhostUser, getGroupDetails, removeParticipant, removeExpense, updateExpenseSplits } from '@/app/actions/expense';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Check, User, Users, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

import { guestStorage } from '@/lib/guest-storage';
import { toast } from '@/components/ui/toaster'
import { thrownErrorKey } from '@/lib/errors'

export default function GroupClientPage({ 
  group: initialGroup, 
  participants: initialParticipants, 
  expenses: initialExpenses,
  isGuest,
  groupId
}: { 
  group: any, 
  participants: any[], 
  expenses: any[],
  isGuest: boolean,
  groupId: string
}) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { isExpenseModalOpen, setExpenseModalOpen, setEditingExpense, editingExpense } = useUiStore();
  const [ghostName, setGhostName] = useState('');
  const queryClient = useQueryClient();

  // What? Using React Query with initialData from our Server Component fetch.
  // Why? Allows us to perform optimistic updates on the client without losing SEO/Initial Load speed.
  const { data: groupData } = useQuery({
    queryKey: ['group', groupId],
    queryFn: async () => {
      if (isGuest) {
        const localGroup = guestStorage.getGroup(groupId);
        if (!localGroup) throw new Error('Group not found');
        return { 
          group: localGroup,
          participants: localGroup.participants, 
          expenses: localGroup.expenses,
          error: undefined
        };
      }
      return await getGroupDetails(groupId);
    },
    initialData: () => {
      if (isGuest && typeof window !== 'undefined') {
        const localGroup = guestStorage.getGroup(groupId);
        if (localGroup) return { 
          group: localGroup,
          participants: localGroup.participants, 
          expenses: localGroup.expenses,
          error: undefined
        };
      }
      return !isGuest ? { 
        group: initialGroup, 
        participants: initialParticipants, 
        expenses: initialExpenses,
        error: undefined
      } : null;
    },
    staleTime: 5000
  });

  const group = groupData?.group || initialGroup;
  const participants = groupData?.participants || initialParticipants || [];
  const expenses = groupData?.expenses || initialExpenses || [];

  // What? Calculate debts locally based on fetched expenses
  // Why? Instead of a complex SQL view, we build the balances array and use our pure function `calculateSplit`.
  // We now group everything by currency for Multi-Currency support.
  // Every currency used in this group, the group's own currency first.
  const currencies = [...new Set<string>([group?.currency || DEFAULT_CURRENCY, ...expenses.map((e: any) => e.currency || DEFAULT_CURRENCY)])];
  
  // balancesMap[currency][participantId] = netBalance
  const balancesMap: Record<string, Record<string, number>> = {};
  currencies.forEach(c => {
    balancesMap[c] = {};
    participants.forEach(p => balancesMap[c][p.id] = 0);
  });

  expenses.forEach(exp => {
    const currency = exp.currency || DEFAULT_CURRENCY;
    if (!balancesMap[currency]) return;

    // The payer gets credited (+)
    if (balancesMap[currency][exp.payer_id] !== undefined) {
      balancesMap[currency][exp.payer_id] += exp.amount;
    }
    
    // Everyone involved in the split gets debited (-)
    if (exp.splits) {
      exp.splits.forEach((split: any) => {
         if (balancesMap[currency][split.participant_id] !== undefined) {
           balancesMap[currency][split.participant_id] -= split.amount_owed;
         }
      });
    }
  });

  // What? Run the split algorithm for each currency independently.
  const settlementsByCurrency: Record<string, any[]> = {};
  currencies.forEach(c => {
    const balancesArray: Balance[] = participants.map(p => ({
      participantId: p.id,
      netBalance: balancesMap[c][p.id]
    }));
    settlementsByCurrency[c] = calculateSplit(balancesArray);
  });

  const totalSettlementsCount = Object.values(settlementsByCurrency).reduce((sum, s) => sum + s.length, 0);

  // What? useMutation for Ghost User creation with optimistic update
  const addGhostMutation = useMutation({
    mutationFn: async (name: string) => {
      if (isGuest) return guestStorage.addParticipant(groupId, name);
      return await addGhostUser(groupId, name);
    },
    onMutate: async (newName) => {
      await queryClient.cancelQueries({ queryKey: ['group', groupId] });
      const previousData = queryClient.getQueryData(['group', groupId]);

      if (previousData) {
        queryClient.setQueryData(['group', groupId], (old: any) => ({
          ...old,
          participants: [
            ...old.participants, 
            { id: Math.random().toString(), display_name: newName, group_id: groupId, user_id: null }
          ],
        }));
      }
      return { previousData };
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    }
  });

  const removeParticipantMutation = useMutation({
    mutationFn: async (participantId: string) => {
      if (isGuest) return guestStorage.removeParticipant(groupId, participantId);
      return await removeParticipant(groupId, participantId);
    },
    onMutate: async (participantId) => {
      await queryClient.cancelQueries({ queryKey: ['group', groupId] });
      const previousData = queryClient.getQueryData(['group', groupId]);
      if (previousData) {
        queryClient.setQueryData(['group', groupId], (old: any) => ({
          ...old,
          participants: old.participants.filter((p: any) => p.id !== participantId),
        }));
      }
      return { previousData };
    },
    onError: (e: unknown) => toast.error(t(thrownErrorKey(e))),
    onSuccess: (result: any) => {
      if (result?.error) toast.error(t(result.error));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    }
  });

  const removeExpenseMutation = useMutation({
    mutationFn: async (expenseId: string) => {
      if (isGuest) return guestStorage.deleteExpense(groupId, expenseId);
      return await removeExpense(groupId, expenseId);
    },
    onMutate: async (expenseId) => {
      await queryClient.cancelQueries({ queryKey: ['group', groupId] });
      const previousData = queryClient.getQueryData(['group', groupId]);
      if (previousData) {
        queryClient.setQueryData(['group', groupId], (old: any) => ({
          ...old,
          expenses: old.expenses.filter((e: any) => e.id !== expenseId),
        }));
      }
      return { previousData };
    },
    onError: (e: unknown) => toast.error(t(thrownErrorKey(e))),
    onSuccess: (result: any) => {
      if (result?.error) toast.error(t(result.error));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    }
  });

  const updateSplitsMutation = useMutation({
    mutationFn: async ({ expenseId, participantIds }: { expenseId: string, participantIds: string[] }) => {
      if (isGuest) {
        const expense = expenses.find((e: any) => e.id === expenseId);
        if (!expense) return;
        const splitAmount = Math.round(expense.amount / participantIds.length);
        const newSplits = participantIds.map(pid => ({
          participant_id: pid,
          amount_owed: splitAmount
        }));
        return guestStorage.updateExpense(groupId, expenseId, { splits: newSplits });
      }
      return await updateExpenseSplits(groupId, expenseId, participantIds);
    },
    onMutate: async ({ expenseId, participantIds }) => {
      await queryClient.cancelQueries({ queryKey: ['group', groupId] });
      const previousData = queryClient.getQueryData(['group', groupId]);
      if (previousData) {
        queryClient.setQueryData(['group', groupId], (old: any) => ({
          ...old,
          expenses: old.expenses.map((e: any) => {
            if (e.id === expenseId) {
              const splitAmount = Math.round(e.amount / participantIds.length);
              return { 
                ...e, 
                splits: participantIds.map(pid => ({ 
                  participant_id: pid, 
                  amount_owed: splitAmount 
                })) 
              };
            }
            return e;
          }),
        }));
      }
      return { previousData };
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    }
  });

  const handleAddGhost = async () => {
    if (!ghostName.trim()) return;
    addGhostMutation.mutate(ghostName);
    setGhostName('');
  };

  return (
    <div className="container max-w-4xl mx-auto py-6 px-4 sm:py-8 space-y-6 sm:space-y-8 bg-background text-foreground transition-colors duration-300 min-h-screen">
      
      <div className="flex flex-row items-center justify-between mb-4 sm:mb-6 gap-2 sm:gap-4">
        <Button 
           variant="ghost" 
           size="sm" 
           onClick={() => router.push('/groups')}
           className="text-muted-foreground hover:text-foreground hover:bg-muted -ml-2 px-2 sm:px-3 h-8 sm:h-9 rounded-xl transition-all"
        >
          <ArrowLeft className="w-4 h-4 sm:mr-2" />
          <span className="hidden sm:inline">{t('common.back')}</span>
        </Button>

        <nav className="flex items-center text-sm font-medium text-muted-foreground overflow-hidden">
          <Link href="/groups" className="hover:text-foreground transition-colors whitespace-nowrap">
            {t('common.home')}
          </Link>
          <ChevronRight className="w-4 h-4 mx-0.5 sm:mx-1 text-muted-foreground shrink-0" />
          <span className="text-foreground bg-muted px-2.5 py-1 rounded-md truncate max-w-[150px] sm:max-w-none font-semibold">
            {group?.name || '...'}
          </span>
        </nav>
      </div>

      {/* Group Header */}
      <div className="bg-card border border-border rounded-[2rem] p-6 shadow-sm transition-all">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              {group?.name}
              {isGuest && (
                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-warning text-warning-foreground border border-warning-border">
                  Guest
                </span>
              )}
            </h1>
            <p className="text-sm text-muted-foreground">
              {group && new Date(group.created_at).toLocaleDateString(intlLocale(language), {
                year: "numeric",
                month: "long",
                day: "numeric",
              })} {t('groups.created_at')}
            </p>
          </div>
          <div className="flex-shrink-0">
            <h3 className="text-sm font-medium mb-2 text-muted-foreground">{t('group_details.add_ghost')}</h3>
            <div className="flex gap-2 max-w-sm">
              <input 
                className="flex h-9 w-full rounded-md border border-border px-3 py-1 text-sm bg-input-background text-foreground placeholder:text-placeholder focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder={t('group_details.ghost_placeholder')} 
                value={ghostName}
                onChange={e => setGhostName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddGhost()}
              />
              <Button size="sm" variant="secondary" onClick={handleAddGhost}>{t('common.add')}</Button>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-2">
          <span className="font-semibold text-foreground">{t('group_details.participants')}:</span>
          <ul className="gap-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {participants.map((p: any) => (
              <li key={p.id} className="flex items-center justify-between bg-muted/50 px-2 py-1.5 sm:px-3 sm:py-2 rounded-md border border-border text-xs sm:text-sm w-full text-foreground">
                <span className="truncate mr-1">{p.display_name}</span>
                {/* Ne? Silme butonu - Sadece ghost user'lar silinebilir diyebiliriz ama dökümanda sınır verilmediği için herkesi sililebilir yapıyoruz */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-destructive hover:text-destructive hover:bg-danger-light ml-4 font-bold border border-destructive/30 shadow-sm bg-card"
                  onClick={() => {
                     if (window.confirm(t('common.confirm_delete'))) {
                        removeParticipantMutation.mutate(p.id);
                     }
                  }} 
                  aria-label={t('common.delete')}
                >
                  ×
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Settlements / Debts UI (Borç Sadeleştirme) */}
      <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4 text-foreground">{t('group_details.settlements_title')}</h2>
        {totalSettlementsCount === 0 ? (
          <p className="text-muted-foreground">{t('group_details.no_debts')}</p>
        ) : (
          <div className="space-y-6">
            {currencies.map(currency => {
              const currencySettlements = settlementsByCurrency[currency] || [];
              if (currencySettlements.length === 0) return null;

              return (
                <div key={currency} className="space-y-3">
                  <h3 className="text-lg font-bold flex items-center gap-2 border-l-4 border-primary pl-3 py-1 bg-accent/50 text-muted-foreground">
                    <span className="opacity-70">{currencySymbol(currency)}</span>
                    {currency} {t('group_details.currency_debts')}
                  </h3>
                  <ul className="space-y-3">
                    {currencySettlements.map((tx, idx) => {
                      const fromName = participants.find(p => p.id === tx.from)?.display_name;
                      const toName = participants.find(p => p.id === tx.to)?.display_name;
                      return (
                        <li key={idx} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 bg-danger-light text-destructive rounded-md gap-2 border border-destructive/30">
                          <span className="text-sm sm:text-base"><strong>{fromName}</strong> ➡️ <strong>{toName}</strong> {t('group_details.pays_to')}</span>
                          <span className="font-bold text-base sm:text-lg">{formatCurrency(tx.amount, intlLocale(language), currency)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Expenses List */}
      <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-foreground">{t('group_details.expenses_title')}</h2>
          <Button onClick={() => {
            setEditingExpense(null);
            setExpenseModalOpen(true);
          }}>
            {t('group_details.new_expense')}
          </Button>
        </div>

        {expenses.length === 0 ? (
           <p className="text-muted-foreground">{t('group_details.no_expenses')}</p>
        ) : (
           <div className="space-y-4">
              {expenses.map((exp: any) => (
                <div key={exp.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-card border border-border rounded-md shadow-sm gap-4">
                  <div className="flex-1 min-w-0">
                     <p className="font-semibold truncate text-foreground">{exp.description}</p>
                     <p className="text-xs sm:text-sm text-muted-foreground truncate">{t('group_details.paid_by')}: {exp.payer?.display_name}</p>
                  </div>
                   <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                    <div className="font-bold text-lg text-foreground">
                      {formatCurrency(exp.amount, intlLocale(language), exp.currency || DEFAULT_CURRENCY)}
                    </div>
                     <div className="flex gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-9 px-2 border-border hover:bg-muted rounded-lg transition-all flex items-center gap-2 group"
                          title={t('group_details.participants')}
                        >
                          <div className="relative">
                            <Users className="h-4 w-4 text-muted-foreground group-hover:text-link transition-colors" />
                            <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground ring-1 ring-card shadow-sm">
                              {exp.splits?.length || 0}
                            </span>
                          </div>
                          <ChevronDown className="h-3 w-3 text-muted-foreground group-hover:text-muted-foreground transition-colors" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-56 p-2 rounded-2xl shadow-2xl border-border p-1" align="end">
                        <div className="px-2 py-1.5 border-b mb-1 flex justify-between items-center">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{t('group_details.participants')}</span>
                          <button 
                            onClick={() => updateSplitsMutation.mutate({ expenseId: exp.id, participantIds: participants.map((p: any) => p.id) })}
                            className="text-[9px] font-extrabold text-link hover:text-link uppercase"
                          >
                            {t('common.select_all')}
                          </button>
                        </div>
                        <div className="max-h-[200px] overflow-y-auto space-y-1 p-1 scrollbar-hide">
                          {participants.map((p: any) => {
                            const isSelected = exp.splits?.some((s: any) => s.participant_id === p.id);
                            return (
                              <div 
                                key={p.id}
                                className={cn(
                                  "flex items-center space-x-3 p-1.5 rounded-xl transition-colors cursor-pointer",
                                  isSelected ? "bg-accent/50" : "hover:bg-muted"
                                )}
                                onClick={() => {
                                  const currentIds = exp.splits?.map((s: any) => s.participant_id) || [];
                                  let newIds;
                                  if (isSelected) {
                                    if (currentIds.length <= 1) return; // Prevent empty split
                                    newIds = currentIds.filter((id: string) => id !== p.id);
                                  } else {
                                    newIds = [...currentIds, p.id];
                                  }
                                  updateSplitsMutation.mutate({ expenseId: exp.id, participantIds: newIds });
                                }}
                              >
                                <Checkbox 
                                  checked={isSelected}
                                  className="rounded-md h-4 w-4 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                />
                                <span className="text-xs font-medium truncate text-foreground">{p.display_name}</span>
                              </div>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                   <Button
                     variant="outline"
                     size="sm"
                     onClick={() => {
                       setEditingExpense(exp);
                       setExpenseModalOpen(true);
                     }}
                     className="text-link border-primary hover:bg-accent hover:text-link rounded-lg shadow-sm"
                   >
                     {t('common.edit')}
                   </Button>
                   <Button
                     variant="destructive"
                     size="sm"
                     onClick={() => {
                       if (window.confirm(t('common.confirm_delete'))) {
                         removeExpenseMutation.mutate(exp.id);
                       }
                     }}
                   >
                     {t('common.delete')}
                    </Button>
                  </div>
                   </div>
                </div>
              ))}

              {/* Multi-Currency Totals inside the Expense box */}
              <div className="p-4 bg-card border border-border mt-4 rounded-md shadow-sm space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-lg text-muted-foreground">{t('group_details.total_expense')}</span>
                  <div className="flex flex-col items-end gap-1">
                    {currencies.map(currency => {
                      const total = expenses
                        .filter((exp: any) => (exp.currency || DEFAULT_CURRENCY) === currency)
                        .reduce((sum: number, exp: any) => sum + exp.amount, 0);
                      
                      if (total === 0) return null;

                      return (
                        <span key={currency} className="text-lg font-extrabold text-foreground">
                          {formatCurrency(total, intlLocale(language), currency)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
           </div>
        )}
      </div>

      <Dialog open={isExpenseModalOpen} onOpenChange={(open) => {
        setExpenseModalOpen(open);
        if (!open) setEditingExpense(null);
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingExpense ? t('forms.editing') : t('group_details.new_expense')}
            </DialogTitle>
          </DialogHeader>
          <ExpenseForm groupId={groupId} participants={participants} isGuest={isGuest} defaultCurrency={group?.currency} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
