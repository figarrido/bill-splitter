import { useState } from 'react';

import type { ErrorCode } from '@/types/index';

interface Field {
  /** What the bill has, saved or on its way. */
  value: string;
  /** What went wrong with its last save. */
  error?: ErrorCode;
  /** What is wrong with a text, before sending it anywhere. */
  check: (text: string) => ErrorCode | undefined;
  save: (text: string) => void;
}

/** A field that is saved when it is left. While its text is wrong, it keeps it and says why. */
export function useField({ value, error, check, save }: Field) {
  const [typed, setTyped] = useState<string>();
  const [wrong, setWrong] = useState<ErrorCode>();

  return {
    value: typed ?? value,
    error: wrong ?? error,
    onValueChange: (text: string) => {
      setTyped(text);
      setWrong(undefined);
    },
    onBlur: () => {
      if (typed === undefined) {
        return;
      }
      const problem = check(typed);
      setWrong(problem);
      if (!problem) {
        setTyped(undefined);
        save(typed);
      }
    },
    /** Back to what the bill has. */
    reset: () => {
      setTyped(undefined);
      setWrong(undefined);
    },
  };
}
