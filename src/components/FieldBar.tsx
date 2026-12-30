'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { type Dictionary } from '@/dictionaries/es';
import { holdInView, keepInView, pageFields, ROOM } from '@/lib/fields';
import { cn } from '@/lib/utils';

/** The same as Enter, or Shift + Enter, in the field in use, whatever that does there. */
function press(step: 1 | -1) {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: step === -1, bubbles: true, cancelable: true }));
}

/**
 * "Anterior" and "Siguiente" right above a phone's keyboard, because an iPhone's number pad has no Enter key.
 * A mouse never sees it. Without `visualViewport` nobody can tell where the keyboard is: it stays at the bottom.
 */
export default function FieldBar({ t, children }: { t: Dictionary['editor']; children: React.ReactNode }) {
  const [field, setField] = useState<{ first: boolean; last: boolean }>();
  const barRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const screen = window.visualViewport;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    let release: (() => void) | undefined;

    function place() {
      if (screen && barRef.current && roomRef.current) {
        // From the top: where `bottom` is changes with the browser's own bar
        Object.assign(barRef.current.style, { top: 0, bottom: 'auto', translate: `0 calc(${screen.offsetTop + screen.height}px - 100%)` });
        // So that the last fields can scroll to above the keyboard and the bar. Chrome for iPhone shrinks the page itself
        // for the keyboard, Safari doesn't: the second part is for both.
        const keyboard = Math.max(0, document.documentElement.clientHeight - screen.height * screen.scale);
        roomRef.current.style.height = `${keyboard + (touch ? ROOM : 0)}px`;
      }
    }
    function handleFocus() {
      const fields = pageFields();
      const index = fields.indexOf(document.activeElement as HTMLElement);
      setField(index === -1 ? undefined : { first: index === 0, last: index === fields.length - 1 });
      release?.();
      release = undefined;
      if (index !== -1) {
        keepInView(fields[index]);
        release = touch ? holdInView(fields[index]) : undefined;
      }
    }
    function handleResize() {
      place();
      handleFocus();
    }

    function handleBlur(e: FocusEvent) {
      if (!e.relatedTarget) {
        setField(undefined);
      }
    }

    // What appears above the field in use, a new item or an error, pushes it down
    const growth = new ResizeObserver(handleFocus);
    growth.observe(document.body);
    place();
    document.addEventListener('focusin', handleFocus);
    document.addEventListener('focusout', handleBlur);
    screen?.addEventListener('resize', handleResize);
    screen?.addEventListener('scroll', place);
    return () => {
      release?.();
      growth.disconnect();
      document.removeEventListener('focusin', handleFocus);
      document.removeEventListener('focusout', handleBlur);
      screen?.removeEventListener('resize', handleResize);
      screen?.removeEventListener('scroll', place);
    };
  }, []);

  const button = 'type-label flex min-h-12 flex-1 items-center gap-2 rounded-lg px-3 aria-disabled:text-bar-muted';
  return (
    <>
      <div ref={roomRef} className="shrink-0" />
      <div
        ref={barRef}
        aria-label={t.steps}
        className={cn('fixed inset-x-0 bottom-0 z-10 hidden bg-foreground px-2 py-1 text-background [--ring:var(--background)]', field && 'pointer-coarse:flex')}
        role="toolbar"
        tabIndex={-1}
        // The field keeps the focus, and with it the keyboard
        onMouseDown={(e) => { e.preventDefault(); }}
      >
        <button aria-disabled={field?.first} className={button} tabIndex={-1} type="button" onClick={() => { press(-1); }}>
          <ChevronUp aria-hidden size={20} />
          {t.previous}
        </button>
        <button className={cn(button, 'justify-end')} tabIndex={-1} type="button" onClick={() => { press(1); }}>
          {field?.last ? t.done : t.next}
          <ChevronDown aria-hidden className={cn(field?.last && 'hidden')} size={20} />
        </button>
      </div>
      <div className={cn(field && 'pointer-coarse:hidden')}>{children}</div>
    </>
  );
}
