// What? Landing page for a mobile invite link (https://<this site>/join/<token>).
// Why? When the app is installed, iOS/Android open the app and this page is never shown. Without the app, it sends
// the person to the store; on Android the invite rides along in the Play link, on iOS they come back and tap
// "Uygulamada aç" (or paste the code in the app's scanner) after installing.
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Button } from '@/components/ui/button';
import { appStoreUrl, INVITE_TOKEN, openInAppUrl, playStoreUrl } from '@/lib/app-links';
import { CopyCode } from './copy-code';

export const metadata: Metadata = {
  title: 'FairSplit daveti',
  description: 'Bir FairSplit grubuna davet edildin.',
};

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ua = ((await headers()).get('user-agent') ?? '').toLowerCase();
  const isAndroid = ua.includes('android');
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const appStore = appStoreUrl();

  if (!INVITE_TOKEN.test(token)) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Geçersiz davet</h1>
        <p className="text-muted-foreground">Bu davet linki tanınmadı. Grubu kuran kişiden yeni bir link iste.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 p-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">Bir FairSplit grubuna davet edildin</h1>
        <p className="text-muted-foreground">
          Uygulamayı indir, giriş yap ya da kayıt ol; gruba otomatik katılırsın.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {!isIOS && (
          <Button asChild size="lg" variant={isAndroid ? 'default' : 'outline'}>
            <a href={playStoreUrl(token)}>Google Play&apos;den indir</a>
          </Button>
        )}
        {!isAndroid && (appStore ? (
          <Button asChild size="lg" variant={isIOS ? 'default' : 'outline'}>
            <a href={appStore}>App Store&apos;dan indir</a>
          </Button>
        ) : (
          <p className="text-center text-sm text-muted-foreground">iPhone uygulaması yakında App Store&apos;da.</p>
        ))}
        <Button asChild size="lg" variant="secondary">
          <a href={openInAppUrl(token)}>Uygulama yüklü, uygulamada aç</a>
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Uygulama açılmazsa bu kodu kopyala, uygulamada Tara ekranından yapıştır:
        </p>
        <CopyCode code={token} />
      </div>
    </main>
  );
}
