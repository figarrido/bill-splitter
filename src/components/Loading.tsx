'use client';

import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';

import { Glass } from '@/components/Foam';
import { EditSkeleton, HomeSkeleton, ViewSkeleton } from '@/components/Skeletons';
import { type Dictionary } from '@/dictionaries/es';
import { cn } from '@/lib/utils';

type Texts = Dictionary['loading'];
type Shape = 'home' | 'view' | 'edit' | 'glass';

const SKELETONS = { home: HomeSkeleton, view: ViewSkeleton, edit: EditSkeleton };
/** In ms. A wait shorter than the first shows nothing; what does show stays for the second; the foam settles in the third. */
const AFTER = { home: 150, view: 150, edit: 150, glass: 1000 };
const HOLD = { home: 300, view: 300, edit: 300, glass: 600 };
const SETTLE = 500;

export const shapeOf = (path: string): Shape => (path === '/' ? 'home' : path.endsWith('/edit') ? 'edit' : 'view');

const WaitContext = createContext<(shape?: Shape) => void>(() => { /* outside the app, as in a test */ });
const TextsContext = createContext<Texts | null>(null);

export const useLoadingTexts = () => useContext(TextsContext);

/** Covers the page while something is waited for: the skeleton of the page to come, or the glass. */
export function useWait(shape?: Shape) {
  const wait = useContext(WaitContext);
  useEffect(() => {
    if (shape) {
      wait(shape);
      return () => { wait(); };
    }
  }, [shape, wait]);
}

/**
 * The foam between pages. It is here, over the page being left, and not in a `loading.tsx`: with one, Next answers
 * 200 before it knows whether a bill exists, and its 404, the redirects and the link preview's tags are lost.
 */
export default function Loading({ t, children }: { t: Texts; children: React.ReactNode }) {
  const pathname = usePathname();
  const [waiting, setWaiting] = useState<Shape>();
  const [shown, setShown] = useState<{ shape: Shape; since: number; leaving?: boolean }>();

  useEffect(() => {
    // The browser's own back and forward. A page it still has comes before anything shows
    function handlePopState() {
      const path = window.location.pathname;
      // The same one: back and forward again before the other page came, and it never will
      setWaiting(path === pathname ? undefined : shapeOf(path));
    }
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      setWaiting(undefined);
    };
  }, [pathname]);

  useEffect(() => {
    const covered = shown && !shown.leaving;
    let ms: number;
    let next: typeof shown;
    if (waiting) {
      if (covered) {
        // What already covers the page stays, whatever is waited for next
        return;
      }
      ms = AFTER[waiting];
      next = { shape: waiting, since: Date.now() + ms };
    } else if (covered) {
      ms = shown.since + HOLD[shown.shape] - Date.now();
      next = { ...shown, leaving: true };
    } else if (shown) {
      ms = SETTLE;
    } else {
      return;
    }
    const timer = setTimeout(() => { setShown(next); }, ms);
    return () => { clearTimeout(timer); };
  }, [waiting, shown]);

  useEffect(() => {
    const pause = () => { document.documentElement.toggleAttribute('data-hidden', document.hidden); };
    document.addEventListener('visibilitychange', pause);
    return () => { document.removeEventListener('visibilitychange', pause); };
  }, []);

  const Skeleton = shown && shown.shape !== 'glass' ? SKELETONS[shown.shape] : undefined;
  return (
    <WaitContext value={setWaiting}>
      <TextsContext value={t}>
        {children}
        <p className="sr-only" role="status">{shown && !shown.leaving ? t.label : null}</p>
        {shown ? (
          <div key={shown.since} aria-hidden className={cn('foam foam-cover fixed inset-0 z-50 overflow-hidden', shown.leaving && 'foam-leaving')} data-foam={shown.shape}>
            <div className="foam-paper absolute inset-0 bg-background" />
            <div className="relative h-full">{Skeleton ? <Skeleton /> : <Glass text={t.moment} />}</div>
          </div>
        ) : null}
      </TextsContext>
    </WaitContext>
  );
}
