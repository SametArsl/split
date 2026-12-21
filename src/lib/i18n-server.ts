// What? Translations for server components (pages rendered on the server, such as /join and /verify-email).
// Why? The language picked in the browser is also kept in a cookie, so the server can render the same language.
import { cookies, headers } from 'next/headers';
import { DEFAULT_LANGUAGE, isLanguage, LANG_COOKIE, loadMessages, makeTranslator, pickLanguage, type Language } from '@/lib/i18n';

export async function getServerLanguage(): Promise<Language> {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLanguage(saved)) return saved;
  const accept = (await headers()).get('accept-language') ?? '';
  return pickLanguage(accept.split(',')) ?? DEFAULT_LANGUAGE;
}

export async function getServerT() {
  const language = await getServerLanguage();
  return { language, t: makeTranslator(await loadMessages(language)) };
}
