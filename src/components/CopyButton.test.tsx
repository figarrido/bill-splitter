import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import CopyButton from './CopyButton';

it('copies the short view link', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<CopyButton code="x7Kq9mP2wR4t" />);

  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));

  expect(await screen.findByText('Copied!')).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/b/x7Kq9mP2wR4t`);
});
