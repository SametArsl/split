// Copies the mobile app's translation files into src/locales, so the web says the same thing in the same 25 languages.
// Usage: node scripts/sync-locales.mjs ../fairsplit-mobile
// Texts only the web needs live in src/locales/web/ and are not touched.
import { copyFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const mobile = process.argv[2];
if (!mobile) {
  console.error('Usage: node scripts/sync-locales.mjs <path to fairsplit-mobile>');
  process.exit(1);
}
const from = resolve(mobile, 'locales');
const to = resolve('src/locales');
const files = readdirSync(from).filter(f => f.endsWith('.json'));
for (const f of files) copyFileSync(join(from, f), join(to, f));
console.log(`Copied ${files.length} files from ${from}`);
