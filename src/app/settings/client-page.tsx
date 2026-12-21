"use client"

// Settings, like the mobile Settings tab: profile, theme, language, default currency, log out, delete account.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Globe, LogOut, Moon, Wallet } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { Button } from '@/components/ui/button';
import { confirmAction } from '@/components/ui/confirm-dialog';
import { toast } from '@/components/ui/toaster';
import { MemberAvatar } from '@/components/group/member-avatar';
import { LANGUAGES, type Language } from '@/lib/i18n';
import { CURRENCIES } from '@/lib/currencies';
import { usePreferences } from '@/store/preferences';
import { logout } from '@/app/(auth)/login/actions';
import { deleteAccount } from './actions';
import { cn } from '@/lib/utils';

type ThemeChoice = 'light' | 'dark' | 'system';

export default function SettingsClientPage({ user }: { user: { name: string; email: string } | null }) {
  const { t, language, setLanguage } = useTranslation();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const { defaultCurrency, setDefaultCurrency } = usePreferences();
  const [deleting, setDeleting] = useState(false);
  // next-themes knows the theme only in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const themes: { key: ThemeChoice; label: string }[] = [
    { key: 'light', label: t('settings.theme_light') },
    { key: 'dark', label: t('settings.theme_dark') },
    { key: 'system', label: t('settings.theme_system') },
  ];

  const signOut = async () => {
    const ok = await confirmAction({ title: t('settings.account'), description: t('settings.logout_confirm'), confirmLabel: t('common.logout'), destructive: true });
    if (ok) await logout();
  };

  const removeAccount = async () => {
    const ok = await confirmAction({
      title: t('settings.delete_account_title'),
      description: t('settings.delete_account_message'),
      confirmLabel: t('settings.delete_account'),
      destructive: true,
    });
    if (!ok) return;
    setDeleting(true);
    const result = await deleteAccount();
    if ('error' in result) {
      toast.error(t(result.error));
      setDeleting(false);
      return;
    }
    router.replace('/login');
  };

  const selectClass = 'h-10 max-w-48 rounded-xl border border-border bg-input-background px-3 text-sm font-semibold';

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">{t('settings.title')}</h1>

      <section className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5">
        <MemberAvatar name={user?.name || '?'} size={56} you />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-extrabold">{user ? user.name : t('settings.not_logged_in')}</p>
          {user && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
        </div>
        {!user && <Button asChild><Link href="/login">{t('auth.login')}</Link></Button>}
      </section>

      <section className="divide-y divide-border rounded-3xl border border-border bg-card">
        <Row icon={Moon} label={t('settings.theme')}>
          <div role="radiogroup" className="flex rounded-xl bg-input-background p-1">
            {themes.map(o => {
              const on = mounted && theme === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setTheme(o.key)}
                  className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold', on ? 'border border-border bg-card text-foreground' : 'text-muted-foreground')}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </Row>
        <Row icon={Globe} label={t('settings.language')}>
          <select aria-label={t('settings.language')} value={language} onChange={e => setLanguage(e.target.value as Language)} className={selectClass}>
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.nativeName}</option>)}
          </select>
        </Row>
        <Row icon={Wallet} label={t('settings.default_currency')}>
          <select aria-label={t('settings.default_currency')} value={defaultCurrency} onChange={e => setDefaultCurrency(e.target.value)} className={selectClass}>
            {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>)}
          </select>
        </Row>
      </section>

      {user && (
        <>
          <Button variant="destructive" className="h-12 rounded-2xl text-base font-bold" onClick={signOut}>
            <LogOut className="h-5 w-5" /> {t('common.logout')}
          </Button>
          <button
            type="button"
            disabled={deleting}
            onClick={removeAccount}
            className="mx-auto py-2 text-sm font-bold text-destructive hover:underline disabled:opacity-50"
          >
            {deleting ? t('common.loading') : t('settings.delete_account')}
          </button>
        </>
      )}
    </div>
  );
}

function Row({ icon: Icon, label, children }: { icon: typeof Moon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-input-background">
        <Icon className="h-[19px] w-[19px]" />
      </div>
      <p className="flex-1 text-[15px] font-semibold">{label}</p>
      {children}
    </div>
  );
}
