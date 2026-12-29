import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import Home from './page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const from = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ supabase: { from } }));

it('offers a new bill without reading or linking to existing ones', () => {
  render(<Home />);

  expect(screen.getByRole('button', { name: 'Create Bill' })).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(from).not.toHaveBeenCalled();
});
