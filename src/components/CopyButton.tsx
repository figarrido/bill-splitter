'use client';

import { Check, Copy } from 'lucide-react';

import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';
import { useCopy } from '@/lib/useCopy';

interface CopyButtonProps {
  code: string;
  t: Dictionary['copyLink'];
  variant?: 'primary' | 'secondary';
}

export default function CopyButton({ code, t, variant = 'secondary' }: CopyButtonProps) {
  const { copied, copy } = useCopy();

  return (
    <Button variant={variant} onClick={() => void copy(`${window.location.origin}/b/${code}`)}>
      {copied ? <Check aria-hidden size={20} /> : <Copy aria-hidden size={20} />}
      {copied ? t.copied : t.copy}
    </Button>
  );
}
