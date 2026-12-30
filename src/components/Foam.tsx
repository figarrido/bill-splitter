import { cn } from '@/lib/utils';

import type { CSSProperties } from 'react';

type Vars = CSSProperties & Record<`--${string}`, string>;

interface BlockProps {
  /** Its height in pixels; its width goes in `className`. */
  h: number;
  /** How far down the screen it is, from 0 to 1: the foam reaches the lower ones first, as if it rose through the page. */
  y: number;
  className?: string;
}

/** Where something of the page will be. The foam is already on its way when it appears: most waits are short. */
export function Block({ h, y, className }: BlockProps) {
  return <div className={cn('foam-block rounded-sm', className)} style={{ height: h, '--h': `${h}px`, '--d': `${-0.3 - y * 0.7}s` } as Vars} />;
}

/** Bubbles behind the blocks: the same on every visit, spread by a fixed rule, some already on their way. */
export function Bubbles({ count, from = 0 }: { count: number; from?: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => from + i).map((n) => {
        const rise: Vars = { left: `${(3 + ((n * 0.618) % 1) * 94).toFixed(1)}%`, '--t': `${(2.4 + ((n * 5) % 7) * 0.4).toFixed(1)}s`, '--d': `${(-(n * 1.37) % 4).toFixed(2)}s` };
        const bubble: Vars = { '--w': `${5 + ((n * 7) % 5) * 4}px`, '--s': `${0.7 + (n % 4) * 0.25}s`, '--a': `${3 + (n % 3) * 3}px`, ...(n % 4 === 1 && { '--c': 'var(--accent)' }) };
        return <span key={n} className="foam-rise" style={rise}><i style={bubble} /></span>;
      })}
    </div>
  );
}

/** A card of the page to come, with a crown of foam on top. `from` starts its bubbles elsewhere, so cards don't fizz in step. */
export function FoamCard({ bubbles, from, className, children }: { bubbles: number; from?: number; className?: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="foam-paper absolute inset-0 bg-card" />
      <div className="foam-crown"><i /><i /></div>
      <Bubbles count={bubbles} from={from} />
      <div className={cn('relative', className)}>{children}</div>
    </div>
  );
}

const CUP = 'M14 22h50l-5 76a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6Z';

/** For a wait with no page shape to show. */
export function Glass({ text }: { text: string }) {
  return (
    <div className="foam-paper flex h-full flex-col items-center justify-center gap-5">
      <svg fill="none" height="120" viewBox="0 0 92 112" width="98">
        <clipPath id="cup"><path d={CUP} /></clipPath>
        <path className="fill-muted" d={CUP} />
        <g clipPath="url(#cup)">
          <g className="foam-beer">
            <path className="fill-warning" d="M8 34h62v74H8Z" />
            <path className="fill-card" d="M8 40V28c4-8 13-9 18-3 5-8 17-8 21 0 5-6 17-5 23 4v11c-6 6-12 3-15 0-5 6-13 6-17 0-5 6-12 6-16 0-4 5-10 5-14 0Z" />
            {[[28, 92], [42, 96], [50, 88]].map(([x, y], i) => <circle key={x} className="fill-card" cx={x} cy={y} r="2.6" style={{ '--d': `${i * 0.45}s` } as Vars} />)}
          </g>
        </g>
        <g className="stroke-foreground" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5">
          <path d={CUP} />
          <path d="M63 38h9a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12H61" />
        </g>
      </svg>
      <p className="type-label">{text}</p>
    </div>
  );
}
