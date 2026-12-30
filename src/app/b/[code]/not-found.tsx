import NotFoundMessage from '@/components/NotFoundMessage';
import { getDictionary } from '@/lib/language';

export default async function NotFound() {
  const { bill, billHint, home } = (await getDictionary()).notFound;
  return <NotFoundMessage hint={billHint} home={home} title={bill} />;
}
