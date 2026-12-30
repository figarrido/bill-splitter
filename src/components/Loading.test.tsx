import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import es from '@/dictionaries/es';

import Loading, { useWait } from './Loading';
import PageLink from './PageLink';

const nav = vi.hoisted(() => ({ path: '/', pending: false }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
  useLinkStatus: () => ({ pending: nav.pending }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(nav, { path: '/', pending: false });
});
afterEach(() => { vi.useRealTimers(); });

const pass = (ms: number) => { act(() => { vi.advanceTimersByTime(ms); }); };
/** The wait is over: it is held, then the foam settles. Two steps, because React sets the second timer after the first. */
const settle = () => { pass(600); pass(500); };
const foam = () => document.querySelector<HTMLElement>('[data-foam]')?.dataset.foam;
const home = <Loading t={es.loading}><PageLink href="/b/c1/edit">Cumple</PageLink></Loading>;

it('shows nothing extra when the next page comes in under 150 ms', () => {
  const { rerender } = render(home);
  nav.pending = true;
  rerender(<Loading t={es.loading}><PageLink href="/b/c1/edit">Cumple</PageLink></Loading>);
  pass(149);
  expect(foam()).toBeUndefined();

  nav.path = '/b/c1/edit';
  rerender(<Loading t={es.loading}>the bill</Loading>);
  pass(5000);
  expect(foam()).toBeUndefined();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it("covers a longer wait with the next page's skeleton, said once, and lets the foam settle when the page is there", () => {
  const { rerender } = render(home);
  nav.pending = true;
  rerender(<Loading t={es.loading}><PageLink href="/b/c1/edit">Cumple</PageLink></Loading>);
  pass(150);
  expect(foam()).toBe('edit');
  expect(screen.getByRole('status')).toHaveTextContent(/^Cargando$/);
  expect(document.querySelector('[data-foam]')).toHaveAttribute('aria-hidden', 'true');

  // It came right after: what just appeared stays long enough to be seen
  nav.path = '/b/c1/edit';
  rerender(<Loading t={es.loading}>the bill</Loading>);
  pass(299);
  expect(document.querySelector('.foam-leaving')).toBeNull();
  pass(1);
  expect(document.querySelector('.foam-leaving')).not.toBeNull();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  pass(500);
  expect(foam()).toBeUndefined();
});

it.each([['/', 'home'], ['/b/c2', 'view'], ['/b/c2/edit', 'edit']])('going back to %s shows its skeleton until it is there', (path, shape) => {
  nav.path = '/somewhere';
  const { rerender } = render(<Loading t={es.loading}>one page</Loading>);
  window.history.replaceState(null, '', path);
  fireEvent.popState(window);
  pass(150);
  expect(foam()).toBe(shape);

  nav.path = path;
  rerender(<Loading t={es.loading}>the other page</Loading>);
  settle();
  expect(foam()).toBeUndefined();
});

it('uncovers the page for somebody who goes back and changes their mind before the other page comes', () => {
  nav.path = '/b/c2';
  render(<Loading t={es.loading}>the bill</Loading>);
  window.history.replaceState(null, '', '/');
  fireEvent.popState(window);
  pass(150);
  expect(foam()).toBe('home');

  // Forward again: the path is the one it always was, so nothing else says that the wait is over
  window.history.replaceState(null, '', '/b/c2');
  fireEvent.popState(window);
  settle();
  expect(foam()).toBeUndefined();
});

it('pauses while the tab is hidden', () => {
  render(home);
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(document.documentElement).toHaveAttribute('data-hidden');
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  expect(document.documentElement).not.toHaveAttribute('data-hidden');
});

it('keeps what is already on the screen when one wait follows another', () => {
  function Two({ shape }: { shape?: 'glass' | 'edit' }) {
    useWait(shape);
    return null;
  }
  const { rerender } = render(<Loading t={es.loading}><Two shape="glass" /></Loading>);
  pass(999);
  expect(foam()).toBeUndefined();
  pass(1);
  expect(foam()).toBe('glass');
  rerender(<Loading t={es.loading}><Two shape="edit" /></Loading>);
  pass(3000);
  expect(foam()).toBe('glass');
  rerender(<Loading t={es.loading}><Two /></Loading>);
  settle();
  expect(foam()).toBeUndefined();
});
