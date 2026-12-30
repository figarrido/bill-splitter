'use client';

import Link, { useLinkStatus } from 'next/link';

import { shapeOf, useWait } from '@/components/Loading';

/** A link to another page of the app: it looks pressed until that page is there, whose skeleton shows if it takes long. */
export default function PageLink({ href, children, ...props }: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return (
    <Link href={href} {...props}>
      {children}
      <Pending href={href} />
    </Link>
  );
}

function Pending({ href }: { href: string }) {
  const { pending } = useLinkStatus();
  useWait(pending ? shapeOf(href) : undefined);
  return pending ? <span data-pending hidden /> : null;
}
