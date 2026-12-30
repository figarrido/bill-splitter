import Image, { type StaticImageData } from 'next/image';

import PageLink from '@/components/PageLink';
import PageShell from '@/components/PageShell';
import { buttonVariants } from '@/components/ui/button';

import mug from '../../public/brand/mug.svg';

export default function NotFoundMessage({ title, hint, home }: { title: string; hint: string; home: string }) {
  return (
    <PageShell className="items-center justify-center text-center">
      <Image alt="" className="h-50 w-auto" height={200} loading="eager" src={mug as StaticImageData} width={177} />
      <h1 className="type-title mt-6 text-balance">{title}</h1>
      <p className="mt-2 text-balance">{hint}</p>
      <PageLink className={buttonVariants({ className: 'mt-6' })} href="/">
        {home}
      </PageLink>
    </PageShell>
  );
}
