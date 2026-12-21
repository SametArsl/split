// What? Converts a formatted currency string or float to an integer representation (Kuruş/Cents).
// Why? We must store all financial data as integers in the database to prevent floating-point precision loss.
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

// What? Converts the integer (Kuruş/Cents) from the DB back to a string/float for the UI.
// Why? Users expect to see standard decimal formats (like 930.00 TL), not isolated large numbers like 93000.
export function fromCents(cents: number): number {
  return cents / 100;
}

// The app's language codes are plain ISO codes, which Intl accepts, except Chinese (the app uses simplified script).
export function intlLocale(language: string): string {
  return language === 'zh' ? 'zh-CN' : language;
}

// What? Formats the cents value into a localized currency string.
// Why? To display visually appealing amounts to the user depending on their locale (e.g., ₺930.00).
export function formatCurrency(cents: number, locale: string = 'tr-TR', currency: string = 'TRY'): string {
  const value = fromCents(cents);
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
  } catch {
    // An unknown or legacy currency code: show the plain number with the code.
    return `${value.toFixed(2)} ${currency}`;
  }
}

/** Like formatCurrency, but drops the decimals when the amount is whole (₺5.030 instead of ₺5.030,00), as the mobile app does. */
export function formatCurrencyCompact(cents: number, currency: string = 'TRY', locale: string = 'tr-TR'): string {
  const value = fromCents(cents);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}
