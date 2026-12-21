// What? Expense categories, the same keys as the mobile app (fairsplit-mobile utils/categories.ts).
// Why? The category is stored on the expense, so both apps must use the same keys.
import { Box, BedDouble, Car, Clapperboard, FileText, HeartPulse, ShoppingBag, UtensilsCrossed, type LucideIcon } from 'lucide-react';

export interface Category {
  key: string;
  labelKey: string;
  icon: LucideIcon;
}

export const CATEGORIES: Category[] = [
  { key: 'food', labelKey: 'categories.food', icon: UtensilsCrossed },
  { key: 'transport', labelKey: 'categories.transport', icon: Car },
  { key: 'accommodation', labelKey: 'categories.accommodation', icon: BedDouble },
  { key: 'entertainment', labelKey: 'categories.entertainment', icon: Clapperboard },
  { key: 'shopping', labelKey: 'categories.shopping', icon: ShoppingBag },
  { key: 'health', labelKey: 'categories.health', icon: HeartPulse },
  { key: 'bills', labelKey: 'categories.bills', icon: FileText },
  { key: 'other', labelKey: 'categories.other', icon: Box },
];

export function categoryIcon(key: string | null | undefined): LucideIcon {
  return CATEGORIES.find(c => c.key === key)?.icon ?? Box;
}

// Same colours as the mobile statistics screen.
export const CATEGORY_COLORS: Record<string, string> = {
  food: '#f97316',
  transport: '#3b82f6',
  accommodation: '#8b5cf6',
  entertainment: '#ec4899',
  shopping: '#f59e0b',
  health: '#10b981',
  bills: '#6b7280',
  other: '#94a3b8',
};
