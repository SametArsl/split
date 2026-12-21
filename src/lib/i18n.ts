// What? The 25 languages FairSplit supports, and how their texts are loaded and looked up.
// Why? The web shares the mobile app's translation files (src/locales/<code>.json, copied from fairsplit-mobile),
// so both apps say the same thing in the same 25 languages. Texts only the web needs live in src/locales/web/.
import en from '@/locales/en.json';
import webEn from '@/locales/web/en.json';

export type Language =
  | 'en' | 'tr' | 'de' | 'es' | 'ar' | 'fr' | 'pt' | 'hi' | 'zh'
  | 'id' | 'ru' | 'ja' | 'ko' | 'it' | 'nl' | 'bn' | 'sw' | 'vi'
  | 'th' | 'uk' | 'pl' | 'sv' | 'no' | 'da' | 'fi';

export interface LanguageOption {
  code: Language;
  nativeName: string;
  rtl?: boolean;
}

// Same order and names as the mobile app's language picker.
export const LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeName: 'English' },
  { code: 'tr', nativeName: 'Türkçe' },
  { code: 'ar', nativeName: 'العربية', rtl: true },
  { code: 'fr', nativeName: 'Français' },
  { code: 'de', nativeName: 'Deutsch' },
  { code: 'es', nativeName: 'Español' },
  { code: 'pt', nativeName: 'Português' },
  { code: 'hi', nativeName: 'हिन्दी' },
  { code: 'zh', nativeName: '中文' },
  { code: 'id', nativeName: 'Bahasa Indonesia' },
  { code: 'ru', nativeName: 'Русский' },
  { code: 'ja', nativeName: '日本語' },
  { code: 'ko', nativeName: '한국어' },
  { code: 'it', nativeName: 'Italiano' },
  { code: 'nl', nativeName: 'Nederlands' },
  { code: 'bn', nativeName: 'বাংলা' },
  { code: 'sw', nativeName: 'Kiswahili' },
  { code: 'vi', nativeName: 'Tiếng Việt' },
  { code: 'th', nativeName: 'ภาษาไทย' },
  { code: 'uk', nativeName: 'Українська' },
  { code: 'pl', nativeName: 'Polski' },
  { code: 'sv', nativeName: 'Svenska' },
  { code: 'no', nativeName: 'Norsk' },
  { code: 'da', nativeName: 'Dansk' },
  { code: 'fi', nativeName: 'Suomi' },
];

export const DEFAULT_LANGUAGE: Language = 'en';
export const LANG_COOKIE = 'lang';

const SUPPORTED = new Set<string>(LANGUAGES.map(l => l.code));

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && SUPPORTED.has(value);
}

export function isRtl(lang: Language): boolean {
  return LANGUAGES.some(l => l.code === lang && l.rtl);
}

/** Picks the first supported language from a list such as navigator.languages or an Accept-Language header. */
export function pickLanguage(candidates: readonly string[]): Language | null {
  for (const raw of candidates) {
    const base = raw.trim().split(';')[0].split('-')[0].toLowerCase();
    if (isLanguage(base)) return base;
  }
  return null;
}

export type Messages = Record<string, unknown>;

function merge(base: Messages, extra: Messages): Messages {
  const out: Messages = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    const prev = out[k];
    out[k] = v && typeof v === 'object' && prev && typeof prev === 'object'
      ? merge(prev as Messages, v as Messages)
      : v;
  }
  return out;
}

export const EN_MESSAGES: Messages = merge(en as Messages, webEn as Messages);

// The mobile files name Chinese zh-Hans.json; the language code is zh.
const fileName = (lang: Language) => (lang === 'zh' ? 'zh-Hans' : lang);

/** Loads one language on demand, so the page does not ship all 25 at once. English is always bundled. */
export async function loadMessages(lang: Language): Promise<Messages> {
  if (lang === 'en') return EN_MESSAGES;
  const name = fileName(lang);
  const [app, web] = await Promise.all([
    import(`@/locales/${name}.json`).then(m => m.default as Messages),
    import(`@/locales/web/${name}.json`).then(m => m.default as Messages),
  ]);
  return merge(app, web);
}

function lookup(messages: Messages, key: string): string | undefined {
  let current: unknown = messages;
  for (const part of key.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Messages)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

export type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

/** Looks a key up in the chosen language, then in English, then returns the key itself. `{name}` style placeholders are filled from `vars`. */
export function makeTranslator(messages: Messages): TranslateFn {
  return (key, vars) => {
    const text = lookup(messages, key) ?? lookup(EN_MESSAGES, key) ?? key;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
  };
}
