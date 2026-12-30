'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';

interface CopyButtonProps {
  code: string;
  t: Dictionary['copyLink'];
  variant?: 'primary' | 'secondary';
}

export default function CopyButton({ code, t, variant = 'secondary' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/b/${code}`,
      );
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Silent fail if clipboard permission denied
    }
  }

  return (
    <Button variant={variant} onClick={() => void handleCopy()}>
      {copied ? <Check aria-hidden size={20} /> : <Copy aria-hidden size={20} />}
      {copied ? t.copied : t.copy}
    </Button>
  );
}
