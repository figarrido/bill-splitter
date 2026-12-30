import { notFound, permanentRedirect } from 'next/navigation';

import { getBillCode } from '@/actions/bill';

interface OldAddressProps {
  params: Promise<{ share_token: string; rest?: string[] }>;
}

/** The addresses sent before the short ones: /bills/<share_token> and its /edit. The same answer for everybody. */
export default async function OldAddress({ params }: OldAddressProps) {
  const { share_token, rest = [] } = await params;
  const path = ['', ...rest].join('/');
  if (path !== '' && path !== '/edit') {
    notFound();
  }
  const code = await getBillCode(share_token);
  if (!code.ok) {
    if (code.error === 'billNotFound') {
      notFound();
    }
    throw new Error(code.error);
  }
  permanentRedirect(`/b/${code.data}${path}`);
}
