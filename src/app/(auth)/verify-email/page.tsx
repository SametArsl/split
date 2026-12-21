import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { getServerT } from '@/lib/i18n-server';

export default async function VerifyEmailPage() {
  const { t } = await getServerT();
  return (
    <div className="flex h-screen w-full items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6 text-center">
        <h1 className="text-3xl font-bold">{t('web.verify_title')}</h1>
        <p className="text-muted-foreground w-full">
          {t('web.verify_text')}
        </p>
        <div className="pt-4">
          <Button asChild className="w-full">
            <Link href="/login">{t('web.verify_back')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
