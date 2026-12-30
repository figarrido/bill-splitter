import { beforeEach, expect, it, vi } from 'vitest';

import OldAddress from './page';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ sessionClient: () => Promise.resolve({ rpc }) }));
vi.mock('next/navigation', () => ({
  notFound: () => { throw new Error('404'); },
  permanentRedirect: (to: string) => { throw new Error(`308 ${to}`); },
}));

const open = (rest?: string[]) => OldAddress({ params: Promise.resolve({ share_token: 't1', rest }) });

beforeEach(() => { rpc.mockResolvedValue({ data: { code: 'c1' }, error: null }); });

it('leads a view link sent before the short ones to its bill', async () => {
  await expect(open()).rejects.toThrow('308 /b/c1');
  expect(rpc).toHaveBeenCalledWith('view_bill', { token: 't1' });
});

it('leads an old edit address to the new one', async () => {
  await expect(open(['edit'])).rejects.toThrow('308 /b/c1/edit');
});

it('answers "not found" for an unknown token, and for any other address under it', async () => {
  await expect(open(['other'])).rejects.toThrow('404');
  await expect(open(['edit', 'other'])).rejects.toThrow('404');
  rpc.mockResolvedValue({ data: null, error: null });
  await expect(open()).rejects.toThrow('404');
});

it('never redirects for good to a bill without a code, as while the database is behind the app', async () => {
  rpc.mockResolvedValue({ data: { name: 'Cumple' }, error: null });
  await expect(open()).rejects.toThrow('404');
});

it('says "not found" for a malformed token, but not when the database fails: that one can be tried again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  rpc.mockResolvedValue({ data: null, error: { code: '22P02', message: 'invalid input syntax for type uuid' } });
  await expect(open()).rejects.toThrow('404');
  rpc.mockResolvedValue({ data: null, error: { code: '57014', message: 'canceling statement' } });
  await expect(open()).rejects.toThrow('unexpected');
});
