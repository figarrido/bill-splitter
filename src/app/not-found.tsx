import NotFoundMessage from '@/components/NotFoundMessage';
import { getDictionary } from '@/lib/language';

/** Any address the app doesn't have; without this, Next.js answers with its own page, in English. */
export default async function NotFound() {
  const { page, pageHint, home } = (await getDictionary()).notFound;
  return <NotFoundMessage hint={pageHint} home={home} title={page} />;
}
