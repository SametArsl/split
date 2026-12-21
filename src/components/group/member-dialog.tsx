"use client"

// Add a member by name (mobile MemberSheet). Signed-in groups explain that the member has no account yet.
import { useEffect, useState } from 'react';
import { useTranslation } from '@/context/language-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  open: boolean;
  showUnregisteredNote: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
}

export function MemberDialog({ open, showUnregisteredNote, saving, onClose, onSubmit }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  useEffect(() => { if (open) setName(''); }, [open]);

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="rounded-3xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('group.add_member')}</DialogTitle>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={e => {
            e.preventDefault();
            if (name.trim() && !saving) onSubmit(name.trim());
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="member-name">{t('group.member_name')}</Label>
            <Input id="member-name" autoFocus maxLength={40} placeholder={t('group_details.ghost_placeholder')} value={name} onChange={e => setName(e.target.value)} />
          </div>
          {showUnregisteredNote && <p className="text-[13px] leading-5 text-muted-foreground">{t('group.unregistered_note')}</p>}
          <Button type="submit" className="h-11 rounded-xl" disabled={!name.trim() || saving}>{t('common.add')}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
