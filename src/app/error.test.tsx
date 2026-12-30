import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import Loading from '@/components/Loading';
import en from '@/dictionaries/en';
import es from '@/dictionaries/es';

import ErrorPage from './error';

vi.mock('next/navigation', () => ({ usePathname: () => '/b/c1', useRouter: () => ({}) }));

it.each([es, en])('says in $lang that the page did not load, offers to try again, and keeps the details out', ({ loading }) => {
  const retry = vi.fn();
  const props = { error: new Error('permission denied for table bills'), retry };
  render(<Loading t={loading}><ErrorPage {...props} /></Loading>);

  expect(screen.getByRole('heading', { name: loading.failed })).toBeInTheDocument();
  expect(document.body).not.toHaveTextContent('permission');
  screen.getByRole('button', { name: loading.retry }).click();
  expect(retry).toHaveBeenCalled();
});
