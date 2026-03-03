'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyButtonProps {
  shareToken: string;
}

export default function CopyButton({ shareToken }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/bills/${shareToken}`,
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
    <button
      className="flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
      type="button"
      onClick={() => void handleCopy()}
    >
      {copied ? (
        <Check size={14} />
      ) : (
        <Copy size={14} />
      )}
      {copied ? 'Copied!' : 'Copy link'}
    </button>
  );
}
