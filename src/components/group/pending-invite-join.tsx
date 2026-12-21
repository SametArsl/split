"use client"

// Joins the group of an invite that was opened before logging in (see src/lib/pending-invite.ts).
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/context/language-context';
import { toast } from '@/components/ui/toaster';
import { joinGroupByToken } from '@/hooks/use-group';
import { takePendingInvite } from '@/lib/pending-invite';
import { errorKey } from '@/lib/errors';

export function PendingInviteJoin() {
  const { t } = useTranslation();
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = takePendingInvite();
    if (!token) return;
    joinGroupByToken(token)
      .then(groupId => router.push(`/groups/${groupId}`))
      .catch(e => toast.error(t(errorKey(e, 'errors.invite_invalid'))));
  }, [router, t]);

  return null;
}
