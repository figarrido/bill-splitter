'use client';

import { useState, useSyncExternalStore } from 'react';

import MascotPart from '@/components/MascotPart';

import './mascots.css';

const part = (view: string) => <MascotPart className={`mascot-${view}`} view={view} />;
const never = () => () => { /* it doesn't change */ };

function stopOutOfSight(drawing: HTMLDivElement) {
  const observer = new IntersectionObserver(([entry]) => { drawing.classList.toggle('mascots-away', !entry.isIntersecting); });
  observer.observe(drawing);
  return () => { observer.disconnect(); };
}

/** The home page's drawing: they come in when the page is opened, and each reacts to a mouse or a tap. */
export default function Mascots() {
  // True only where the server drew the page. Coming from another page, the skeleton already showed them together
  const [comesIn, setComesIn] = useState(useSyncExternalStore(never, () => false, () => true));
  const [mugReacts, setMugReacts] = useState(false);
  const [bottleReacts, setBottleReacts] = useState(false);

  /** A reaction that is running finishes first: starting it again changes nothing. */
  const touch = (react: (reacts: boolean) => void) => ({
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') { react(true); } },
    onClick: () => { react(true); },
  });

  return (
    <div ref={stopOutOfSight} aria-hidden className={`mascots w-70 ${comesIn ? 'mascots-in' : ''}`}>
      <MascotPart first className="mascot-blob" view="blob" />
      {part('shadow')}
      {part('star-left')}
      {part('star-right')}
      <span className="mascot-bottle" data-reacts={bottleReacts || undefined}>
        {part('bottle-open')}
        {comesIn ? part('bottle-fist') : null}
        <MascotPart className="mascot-bottle-glass" view="bottle-glass" onAnimationEnd={() => { setBottleReacts(false); }} />
        {part('bottle-body')}
        {part('drops')}
      </span>
      <span className="mascot-mug" data-reacts={mugReacts || undefined}>
        {comesIn ? <>{part('mug-open')}{part('mug-fist')}</> : null}
        <MascotPart className="mascot-mug-hand" view="mug-hand" onAnimationEnd={() => { setComesIn(false); }} />
        {part('mug-body')}
        <MascotPart className="mascot-foam" view="foam" onAnimationEnd={() => { setMugReacts(false); }} />
        {part('mug-wave')}
      </span>
      {comesIn ? part('burst') : null}
      <span aria-hidden className="mascot-hit mascot-hit-mug" {...touch(setMugReacts)} />
      <span aria-hidden className="mascot-hit mascot-hit-bottle" {...touch(setBottleReacts)} />
    </div>
  );
}
