import Image, { type StaticImageData } from 'next/image';

import mascots from '../../public/brand/mug-and-bottle.svg';
import wordmark from '../../public/brand/wordmark.svg';

export const Wordmark = () => <Image alt="Splitner" className="h-auto w-36" height={45} loading="eager" src={wordmark as StaticImageData} width={144} />;

/** The view link's header: small, so that the names show without scrolling. Its skeleton has it too, with no links. */
export default function BillHeader({ logo, children }: { logo: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-center gap-3">
      {logo}
      <Image alt="" className="h-auto w-28 min-w-0 shrink" height={72} loading="eager" src={mascots as StaticImageData} width={112} />
      {children}
    </header>
  );
}
