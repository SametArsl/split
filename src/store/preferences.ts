// What? Preferences kept in this browser, like the mobile app's preferences store.
// Why? The default currency is used for new groups and to order amounts; it is a per-device choice, as on mobile.
// Theme and language have their own stores (next-themes and the language context).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CURRENCY } from '@/lib/currencies';

interface PreferencesState {
  defaultCurrency: string;
  setDefaultCurrency: (currency: string) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    set => ({
      defaultCurrency: DEFAULT_CURRENCY,
      setDefaultCurrency: currency => set({ defaultCurrency: currency }),
    }),
    { name: 'fairsplit_preferences' },
  ),
);
