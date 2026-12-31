import { act, fireEvent, render } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';

import Mascots from './Mascots';

let seen: (entries: { isIntersecting: boolean }[]) => void;
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof seen) { seen = callback; }
    observe() { /* the test says what is in sight */ }
    disconnect() { /* nothing to stop */ }
  });
});

const find = (selector: string) => document.querySelector(selector)!;
const reacts = () => ['mug', 'bottle'].filter((who) => find(`.mascot-${who}`).hasAttribute('data-reacts'));
/** jsdom has no AnimationEvent, so React listens to the old name. */
const finish = (selector: string) => { fireEvent(find(selector), new Event('webkitAnimationEnd', { bubbles: true })); };
/** jsdom has no PointerEvent: this is one, as React reads it. */
const passOver = (who: string, pointerType: string) => { fireEvent(find(`.mascot-hit-${who}`), Object.assign(new MouseEvent('pointerover', { bubbles: true }), { pointerType })); };

it('makes the one that is tapped react, once however many taps, and again when it has finished', () => {
  render(<Mascots />);
  expect(reacts()).toEqual([]);

  fireEvent.click(find('.mascot-hit-mug'));
  fireEvent.click(find('.mascot-hit-mug'));
  expect(reacts()).toEqual(['mug']);

  fireEvent.click(find('.mascot-hit-bottle'));
  expect(reacts()).toEqual(['mug', 'bottle']);

  finish('.mascot-foam');
  expect(reacts()).toEqual(['bottle']);
  finish('.mascot-bottle-glass');
  expect(reacts()).toEqual([]);

  fireEvent.click(find('.mascot-hit-mug'));
  expect(reacts()).toEqual(['mug']);
});

it('reacts to a mouse that comes over it, and not to a finger that may be starting to scroll', () => {
  render(<Mascots />);
  passOver('bottle', 'touch');
  expect(reacts()).toEqual([]);
  passOver('bottle', 'mouse');
  expect(reacts()).toEqual(['bottle']);
});

it('is decoration: no name, no role and no place in the tab order', () => {
  const { container } = render(<Mascots />);
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelectorAll('button, a, [role], [tabindex], img:not([alt=""])')).toHaveLength(0);
});

it('comes in when the server drew the page, and is already together when it is reached from another', async () => {
  const page = document.body.appendChild(document.createElement('div'));
  page.innerHTML = renderToString(<Mascots />);
  const root = await act(() => Promise.resolve(hydrateRoot(page, <Mascots />)));
  expect(find('.mascots')).toHaveClass('mascots-in');
  finish('.mascot-mug-hand');
  expect(find('.mascots')).not.toHaveClass('mascots-in');
  act(() => { root.unmount(); });
  page.remove();

  const { container } = render(<Mascots />);
  expect(container.firstElementChild).not.toHaveClass('mascots-in');
});

it('stops while it is out of sight', () => {
  const { container } = render(<Mascots />);
  const target = container.firstElementChild!;
  seen([{ isIntersecting: false }]);
  expect(target).toHaveClass('mascots-away');
  seen([{ isIntersecting: true }]);
  expect(target).not.toHaveClass('mascots-away');
});
