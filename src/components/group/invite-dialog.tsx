"use client"

// The group's invite link (mobile app/groups/invite.tsx). Without a member it invites anyone (up to 20 people,
// 7 days). With a member without an account, the link is single-use and whoever opens it takes over that member.
// The link opens the app when it is installed, and otherwise the /join page on this site.
import { useEffect, useState } from 'react';
import { Link2, Loader2, Share2 } from 'lucide-react';
import { useTranslation } from '@/context/language-context';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { useActiveInvite, useCreateInvite } from '@/hooks/use-group';
import { errorKey } from '@/lib/errors';
import type { GroupParticipant } from './types';

interface Props {
  open: boolean;
  groupId: string;
  groupName: string;
  /** Set to invite one member without an account. */
  claim: GroupParticipant | null;
  onClose: () => void;
}

export function InviteDialog({ open, groupId, groupName, claim, onClose }: Props) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const active = useActiveInvite(groupId, claim?.id ?? null, open);
  const create = useCreateInvite(groupId);

  useEffect(() => {
    if (!open) {
      create.reset();
      setCopied(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const token = create.data ?? active.data ?? null;
  const link = token ? `${window.location.origin}/join/${token}` : null;
  const claimName = claim?.display_name ?? '';

  const generate = () =>
    create.mutate(claim?.id ?? null, {
      onSuccess: () => setCopied(false),
      onError: e => toast.error(t(errorKey(e, 'invite.create_error'))),
    });

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const share = async () => {
    if (!link) return;
    const text = t('invite.share_message', { name: groupName, link });
    if (navigator.share) {
      try { await navigator.share({ text, url: link }); } catch { /* the person closed the share sheet */ }
    } else {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{claim ? t('invite.claim_title', { name: claimName }) : t('invite.title')}</DialogTitle>
          <DialogDescription>
            {link
              ? (claim ? t('invite.claim_hint', { name: claimName }) : t('web.invite_hint'))
              : (claim ? t('invite.claim_create_hint', { name: claimName }) : t('invite.create_hint'))}
          </DialogDescription>
        </DialogHeader>

        {active.isLoading ? (
          <Loader2 className="mx-auto my-6 h-8 w-8 animate-spin text-muted-foreground" />
        ) : link ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2.5">
              <Link2 className="h-5 w-5 shrink-0 text-muted-foreground" />
              <code className="min-w-0 flex-1 truncate text-sm">{link}</code>
              <Button size="sm" variant={copied ? 'secondary' : 'outline'} className={copied ? 'text-positive' : ''} onClick={copy}>
                {copied ? t('invite.copied') : t('invite.copy')}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{claim ? t('invite.claim_expires') : t('invite.expires')}</p>
            <Button className="h-11 rounded-xl" onClick={share}><Share2 className="h-4 w-4" /> {t('invite.share')}</Button>
            <Button variant="ghost" className="h-10 rounded-xl" disabled={create.isPending} onClick={generate}>{t('invite.new_link')}</Button>
          </div>
        ) : (
          <Button className="h-11 rounded-xl" disabled={create.isPending} onClick={generate}>
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {t('invite.create_link')}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
