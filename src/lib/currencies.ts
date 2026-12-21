// What? The 20 currencies FairSplit offers, the same list and order as the mobile app (fairsplit-mobile utils/currencies.ts).
// Why? A group or expense created on one app must be shown and editable on the other.
export interface CurrencyInfo {
  code: string;
  symbol: string;
}

/** Currencies offered for groups and expenses. The first four are the quick choices. */
export const CURRENCIES: CurrencyInfo[] = [
  { code: 'TRY', symbol: '₺' },
  { code: 'USD', symbol: '$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'JPY', symbol: '¥' },
  { code: 'CNY', symbol: 'CN¥' },
  { code: 'INR', symbol: '₹' },
  { code: 'KRW', symbol: '₩' },
  { code: 'BRL', symbol: 'R$' },
  { code: 'CAD', symbol: 'CA$' },
  { code: 'AUD', symbol: 'A$' },
  { code: 'CHF', symbol: 'CHF' },
  { code: 'SEK', symbol: 'kr' },
  { code: 'NOK', symbol: 'kr' },
  { code: 'DKK', symbol: 'kr' },
  { code: 'PLN', symbol: 'zł' },
  { code: 'UAH', symbol: '₴' },
  { code: 'IDR', symbol: 'Rp' },
  { code: 'THB', symbol: '฿' },
  { code: 'VND', symbol: '₫' },
];

export const CURRENCY_CODES = CURRENCIES.map(c => c.code);
export const DEFAULT_CURRENCY = 'TRY';

export function isCurrency(code: unknown): code is string {
  return typeof code === 'string' && CURRENCY_CODES.includes(code);
}

export function currencySymbol(code: string): string {
  return CURRENCIES.find(c => c.code === code)?.symbol ?? code;
}
