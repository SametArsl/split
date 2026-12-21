"use client"

// What? Utilities for managing groups and expenses in localStorage for Guest Mode.
// Why? To allow users to use the app without signing up.

const STORAGE_KEY = 'split_guest_data';

export interface GuestGroup {
  id: string;
  name: string;
  currency: string;
  created_at: string;
  participants: GuestParticipant[];
  expenses: GuestExpense[];
}

export interface GuestParticipant {
  id: string;
  display_name: string;
}

export interface GuestExpense {
  id: string;
  description: string;
  amount: number; // in cents
  currency: string;
  /** Category key (see src/lib/categories.ts). Older guest expenses have none and count as "other". */
  category?: string;
  payer_id: string;
  created_at: string;
  splits: GuestSplit[];
}

/** A payment between two members, kept only in this browser for guest groups. Amount in cents. */
export interface GuestPayment {
  id: string;
  group_id: string;
  from_participant_id: string;
  to_participant_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'rejected';
  resolved_at?: string | null;
}

const paymentsKey = (groupId: string) => `split_guest_payments_${groupId}`;

export interface GuestSplit {
  participant_id: string;
  amount_owed: number; // in cents
}

export const guestStorage = {
  getGroups: (): GuestGroup[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveGroups: (groups: GuestGroup[]) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  },

  addGroup: (name: string, currency: string = 'TRY', creatorName: string = 'Me'): GuestGroup => {
    const groups = guestStorage.getGroups();
    const newGroup: GuestGroup = {
      id: crypto.randomUUID(),
      name,
      currency,
      created_at: new Date().toISOString(),
      participants: [{ id: 'guest-me', display_name: creatorName }], // Localized default participant
      expenses: []
    };
    guestStorage.saveGroups([newGroup, ...groups]);
    return newGroup;
  },

  deleteGroup: (id: string) => {
    const groups = guestStorage.getGroups();
    const updatedGroups = groups.filter(g => g.id !== id);
    guestStorage.saveGroups(updatedGroups);
    localStorage.removeItem(paymentsKey(id));
    return { success: true };
  },

  getGroup: (id: string): GuestGroup | undefined => {
    const group = guestStorage.getGroups().find(g => g.id === id);
    if (group && group.participants.length === 0) {
      group.participants = [{ id: 'guest-me', display_name: 'Me' }];
    }
    return group;
  },

  addParticipant: (groupId: string, name: string): GuestParticipant => {
    const groups = guestStorage.getGroups();
    const groupIndex = groups.findIndex(g => g.id === groupId);
    if (groupIndex === -1) throw new Error('Group not found');

    const newParticipant: GuestParticipant = {
      id: crypto.randomUUID(),
      display_name: name
    };

    groups[groupIndex].participants.push(newParticipant);
    guestStorage.saveGroups(groups);
    return newParticipant;
  },

  removeParticipant: (groupId: string, participantId: string) => {
    const groups = guestStorage.getGroups();
    const groupIndex = groups.findIndex(g => g.id === groupId);
    if (groupIndex === -1) return;

    const group = groups[groupIndex];
    // Check if participant has expenses or splits
    const hasExpenses = group.expenses.some(e => e.payer_id === participantId);
    const hasSplits = group.expenses.some(e => e.splits.some(s => s.participant_id === participantId));

    if (hasExpenses) throw new Error('errors.delete_participant_has_expenses'); // Use same keys as server
    if (hasSplits) throw new Error('errors.delete_participant_has_splits');

    group.participants = group.participants.filter(p => p.id !== participantId);
    guestStorage.saveGroups(groups);
  },

  addExpense: (groupId: string, expense: Omit<GuestExpense, 'id' | 'created_at'>): GuestExpense => {
    const groups = guestStorage.getGroups();
    const groupIndex = groups.findIndex(g => g.id === groupId);
    if (groupIndex === -1) throw new Error('Group not found');

    const newExpense: GuestExpense = {
      ...expense,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    groups[groupIndex].expenses.unshift(newExpense);
    guestStorage.saveGroups(groups);
    return newExpense;
  },

  deleteExpense: (groupId: string, expenseId: string) => {
    const groups = guestStorage.getGroups();
    const groupIndex = groups.findIndex(g => g.id === groupId);
    if (groupIndex === -1) return;

    groups[groupIndex].expenses = groups[groupIndex].expenses.filter(e => e.id !== expenseId);
    guestStorage.saveGroups(groups);
  },

  updateExpense: (groupId: string, expenseId: string, updates: Partial<GuestExpense>) => {
    const groups = guestStorage.getGroups();
    const groupIndex = groups.findIndex(g => g.id === groupId);
    if (groupIndex === -1) return;

    const group = groups[groupIndex];
    const expenseIndex = group.expenses.findIndex(e => e.id === expenseId);
    if (expenseIndex === -1) return;

    group.expenses[expenseIndex] = { ...group.expenses[expenseIndex], ...updates };
    guestStorage.saveGroups(groups);
  },

  getPayments: (groupId: string): GuestPayment[] => {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(paymentsKey(groupId));
    return raw ? JSON.parse(raw) : [];
  },

  savePayments: (groupId: string, payments: GuestPayment[]) => {
    localStorage.setItem(paymentsKey(groupId), JSON.stringify(payments));
  },

  /** "I paid": a pending payment. In guest mode one person tracks everyone, so they also confirm it. */
  addPayment: (groupId: string, p: Pick<GuestPayment, 'from_participant_id' | 'to_participant_id' | 'amount' | 'currency'>) => {
    const payments = guestStorage.getPayments(groupId);
    payments.push({ ...p, id: crypto.randomUUID(), group_id: groupId, status: 'pending' });
    guestStorage.savePayments(groupId, payments);
  },

  resolvePayment: (groupId: string, paymentId: string, status: 'confirmed' | 'rejected') => {
    const payments = guestStorage.getPayments(groupId).map(p =>
      p.id === paymentId ? { ...p, status, resolved_at: new Date().toISOString() } : p);
    guestStorage.savePayments(groupId, payments);
  },

  cancelPayment: (groupId: string, paymentId: string) => {
    guestStorage.savePayments(groupId, guestStorage.getPayments(groupId).filter(p => p.id !== paymentId));
  },
};
