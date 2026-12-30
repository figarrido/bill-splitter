'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';

interface CopyButtonProps {
  code: string;
  t: Dictionary['copyLink'];
}

export default function CopyButton({ code, t }: CopyButtonProps) {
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
    <Button variant="secondary" onClick={() => void handleCopy()}>
      {copied ? <Check aria-hidden size={20} /> : <Copy aria-hidden size={20} />}
      {copied ? t.copied : t.copy}
    </Button>
  );
}
