import Image, { type StaticImageData } from 'next/image';

import MascotPart from '@/components/MascotPart';
import { cn } from '@/lib/utils';

import wordmark from '../../public/brand/wordmark.svg';

interface BillHeaderProps {
  logo: React.ReactNode;
  children?: React.ReactNode;
  /** The mascots hop once: somebody has just settled. */
  hops?: boolean;
  onHopped?: () => void;
}

export const Wordmark = () => <Image alt="Splitner" className="h-auto w-36" height={45} loading="eager" src={wordmark as StaticImageData} width={144} />;

/** The view link's header: small, so that the names show without scrolling. Its skeleton has it too, with no links. */
export default function BillHeader({ logo, children, hops = false, onHopped }: BillHeaderProps) {
  return (
    <header className="flex items-center justify-center gap-3">
      {logo}
      <div className="relative aspect-[1053/678] w-28 min-w-0 shrink">
        <MascotPart first className="absolute inset-0 size-full" view="back" />
        <MascotPart className={cn('absolute inset-0 size-full origin-[65%_97%] [animation-delay:70ms]', hops && 'motion-safe:animate-hop')} view="bottle" onAnimationEnd={onHopped} />
        <MascotPart className={cn('absolute inset-0 size-full origin-[39%_97%]', hops && 'motion-safe:animate-hop')} view="mug" />
      </div>
      {children}
    </header>
  );
}
