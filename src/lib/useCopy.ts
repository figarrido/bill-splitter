import { useState } from 'react';

/** Copies a text, and for two seconds says it did. */
export function useCopy() {
  const [copied, setCopied] = useState(false);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Silent fail if clipboard permission denied
    }
  }

  return { copied, copy };
}
