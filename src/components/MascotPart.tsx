import { type StaticImageData } from 'next/image';

import drawing from '../../public/brand/mascots.svg';

interface MascotPartProps {
  /** A `<view>` of the file, without its "-only". All are as large as the whole drawing. */
  view: string;
  className?: string;
  /** The one that downloads the file. React would write a preload link for each of the others too, were they not "low". */
  first?: boolean;
  onAnimationEnd?: () => void;
}

/** One part of the mascots' drawing. The browser downloads the file once, however many parts are shown. */
export default function MascotPart({ view, className, first = false, onAnimationEnd }: MascotPartProps) {
  // `next/image` has nothing to add to an SVG, and would send a part's address to its optimizer
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" className={className} fetchPriority={first ? 'high' : 'low'} src={`${(drawing as StaticImageData).src}#${view}-only`} onAnimationEnd={onAnimationEnd} />;
}
