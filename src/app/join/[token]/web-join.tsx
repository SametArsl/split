"use client"

// Joining from the browser, for people who use FairSplit on the web. Signed in: join right away.
// Not signed in: remember the invite and go to login or sign-up; the groups page joins after that.
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/context/language-context';
import { toast } from '@/components/ui/toaster';
import { joinGroupByToken } from '@/hooks/use-group';
import { savePendingInvite } from '@/lib/pending-invite';
import { errorKey } from '@/lib/errors';

export function WebJoin({ token, signedIn }: { token: string; signedIn: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [joining, setJoining] = useState(false);

  const join = async () => {
    setJoining(true);
    try {
      const groupId = await joinGroupByToken(token);
      router.push(`/groups/${groupId}`);
    } catch (e) {
      toast.error(t(errorKey(e, 'errors.invite_invalid')));
      setJoining(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <p className="text-sm font-semibold text-muted-foreground">{t('join.web_section')}</p>
      {signedIn ? (
        <Button size="lg" className="w-full" disabled={joining} onClick={join}>
          {joining && <Loader2 className="h-4 w-4 animate-spin" />} {t('join.web_join')}
        </Button>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild size="lg" className="flex-1" onClick={() => savePendingInvite(token)}>
            <Link href="/login">{t('join.web_login')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="flex-1" onClick={() => savePendingInvite(token)}>
            <Link href="/register">{t('auth.register')}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
