import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import es from '@/dictionaries/es';

import ItemList from './ItemList';

const { addItem } = vi.hoisted(() => ({ addItem: vi.fn() }));
vi.mock('@/actions/item', () => ({ addItem }));
vi.mock('@/actions/participant', () => ({ getItemsWithAssigneesByBillId: () => Promise.resolve({ ok: true, data: [] }) }));

it('says when an item was not saved, keeps what was typed, and takes the message away once it is', async () => {
  addItem.mockResolvedValueOnce({ ok: false, error: 'unexpected' });
  render(<ItemList billId="b1" participants={[]} t={es} tipPercentage={10} />);

  const name = await screen.findByPlaceholderText('Ítem');
  fireEvent.change(name, { target: { value: 'Pisco sour' } });
  fireEvent.change(screen.getByPlaceholderText('0'), { target: { value: '5000' } });
  fireEvent.keyDown(name, { key: 'Enter' });

  expect(await screen.findByRole('alert')).toHaveTextContent(es.errors.unexpected);
  expect(name).toHaveValue('Pisco sour');

  addItem.mockResolvedValueOnce({ ok: true, data: { item_id: 'i1', name: 'Pisco sour', price: 5000, quantity: 1 } });
  fireEvent.keyDown(name, { key: 'Enter' });

  expect(await screen.findByDisplayValue('Pisco sour')).toBeInTheDocument();
  expect((await screen.findByText('Subtotal')).nextElementSibling).toHaveTextContent('$5.000');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
