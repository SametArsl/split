// Shapes the group page works with, the same as the mobile app's components/group/types.ts.
export interface GroupParticipant {
  id: string;
  display_name: string;
  /** Set for members with an account. Null/undefined for unregistered members. */
  user_id?: string | null;
}

export interface GroupExpense {
  id: string;
  description: string;
  /** Cents. */
  amount: number;
  currency?: string | null;
  category?: string | null;
  payer_id: string;
  created_at?: string;
  splits: { participant_id: string; amount_owed: number }[];
}

export interface GroupInfo {
  id: string;
  name: string;
  currency?: string | null;
  type?: string | null;
  created_at?: string;
  created_by?: string | null;
  archived_at?: string | null;
}

export interface PaymentConfirmation {
  id: string;
  group_id: string;
  from_participant_id: string;
  to_participant_id: string;
  /** Cents. */
  amount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'rejected';
  /** When the receiver answered. Missing for pending payments. */
  resolved_at?: string | null;
}

export type GroupTab = 'expenses' | 'balances' | 'members';
