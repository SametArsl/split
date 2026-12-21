"use client"

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/context/language-context';

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 rounded-lg border p-3">
      <code className="flex-1 break-all text-sm">{code}</code>
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
        }}
      >
        {copied ? t('invite.copied') : t('invite.copy')}
      </Button>
    </div>
  );
}
