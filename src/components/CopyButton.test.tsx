import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import es from '@/dictionaries/es';

import CopyButton from './CopyButton';

it('copies the short view link', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<CopyButton code="x7Kq9mP2wR4t" t={es.copyLink} />);

  fireEvent.click(screen.getByRole('button', { name: 'Copiar link' }));

  expect(await screen.findByText('¡Copiado!')).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/b/x7Kq9mP2wR4t`);
});
