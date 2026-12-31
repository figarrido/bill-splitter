import Image, { type StaticImageData } from 'next/image';

import mascots from '../../public/brand/mascots.svg';
import wordmark from '../../public/brand/wordmark.svg';

/** The skeleton has the drawing still; the page brings the one that moves. */
export default function HomeHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex flex-col items-center gap-1">
      <h1>
        <Image alt="Splitner" className="h-auto w-60" height={74} loading="eager" src={wordmark as StaticImageData} width={240} />
      </h1>
      {children ?? <Image alt="" className="h-auto w-70" height={180} loading="eager" src={mascots as StaticImageData} width={280} />}
    </header>
  );
}
