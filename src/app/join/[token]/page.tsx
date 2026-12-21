// What? Landing page for a mobile invite link (https://<this site>/join/<token>).
// Why? When the app is installed, iOS/Android open the app and this page is never shown. Without the app, it sends
// the person to the store; on Android the invite rides along in the Play link, on iOS they come back and tap
// "open in app" (or paste the code in the app's scanner) after installing.
import type { Metadata } from 'next';
import { getServerT } from '@/lib/i18n-server';
import { headers } from 'next/headers';
import { Button } from '@/components/ui/button';
import { appStoreUrl, INVITE_TOKEN, openInAppUrl, playStoreUrl } from '@/lib/app-links';
import { CopyCode } from './copy-code';
import { WebJoin } from './web-join';
import { createServer } from '@/lib/supabase-server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerT();
  return { title: 'FairSplit', description: t('join.title') };
}

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { t } = await getServerT();
  const { data: { user } } = await (await createServer()).auth.getUser();
  const ua = ((await headers()).get('user-agent') ?? '').toLowerCase();
  const isAndroid = ua.includes('android');
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const appStore = appStoreUrl();

  if (!INVITE_TOKEN.test(token)) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">{t('join.invalid_title')}</h1>
        <p className="text-muted-foreground">{t('join.invalid_text')}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 p-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">{t('join.title')}</h1>
        <p className="text-muted-foreground">
          {t('join.subtitle')}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {!isIOS && (
          <Button asChild size="lg" variant={isAndroid ? 'default' : 'outline'}>
            <a href={playStoreUrl(token)}>{t('join.google_play')}</a>
          </Button>
        )}
        {!isAndroid && (appStore ? (
          <Button asChild size="lg" variant={isIOS ? 'default' : 'outline'}>
            <a href={appStore}>{t('join.app_store')}</a>
          </Button>
        ) : (
          <p className="text-center text-sm text-muted-foreground">{t('join.ios_soon')}</p>
        ))}
        <Button asChild size="lg" variant="secondary">
          <a href={openInAppUrl(token)}>{t('join.open_in_app')}</a>
        </Button>
      </div>

      <WebJoin token={token} signedIn={!!user} />

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {t('join.code_hint')}
        </p>
        <CopyCode code={token} />
      </div>
    </main>
  );
}
