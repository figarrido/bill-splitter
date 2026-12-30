import { cache } from 'react';

import { viewBill } from '@/actions/bill';

import type { Metadata } from 'next';

/** The page and its tags both need the bill: this reads it once per request. */
export const readBill = cache(viewBill);

export const noIndex: Metadata = { robots: { index: false } };

/** What a chat shows for a link. A page's `openGraph` replaces its layout's, so each card is built whole. */
function card(title: string, description: string, url: string): Metadata {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'Splitner',
      locale: 'es_CL',
      type: 'website',
      images: [{ url: '/brand/link-preview.png', width: 1200, height: 630, type: 'image/png', alt: 'Splitner' }],
    },
  };
}

export const siteMetadata: Metadata = {
  metadataBase: new URL('https://splitner.app'),
  ...card('Splitner', 'Divide la cuenta entre todos y comparte cuánto le toca a cada persona.', '/'),
};

/** Everyone in the chat sees these tags and its servers keep them: of the bill, only the name. */
export async function billMetadata(shareToken: string): Promise<Metadata> {
  const bill = await readBill(shareToken);
  if (!bill.ok) {
    return noIndex;
  }
  return { ...card(bill.data.name, 'Mira qué pediste y cuánto te toca pagar.', `/bills/${shareToken}`), ...noIndex };
}
