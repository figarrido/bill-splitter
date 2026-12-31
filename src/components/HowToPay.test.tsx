import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import en from '@/dictionaries/en';
import es from '@/dictionaries/es';

import HowToPay, { CopyDetails, PaymentLink } from './HowToPay';

const details = {
  payment_link: 'https://pagos.fintoc.com/ana', transfer_name: 'María Fernanda de los Ángeles Pérez Soto', transfer_rut: '12345678-5', transfer_bank: 'BancoEstado',
  transfer_account_type: 'rut', transfer_account_number: '012345678', transfer_email: null,
};

it('copies the whole block, in Spanish in any language, or one detail', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<><HowToPay details={details} payer="Ana" t={en.payment} /><CopyDetails details={details} t={en.payment} /></>);

  fireEvent.click(screen.getByRole('button', { name: en.payment.copyAll }));
  expect(await screen.findByText(en.payment.copied)).toBeInTheDocument();
  expect(writeText).toHaveBeenLastCalledWith(
    'Nombre: María Fernanda de los Ángeles\nRUT: 12.345.678-5\nBanco: BancoEstado\nTipo de cuenta: Cuenta RUT\nNúmero de cuenta: 012345678',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Copy account number' }));
  expect(writeText).toHaveBeenLastCalledWith('012345678');
  fireEvent.click(screen.getByRole('button', { name: 'Copy name' }));
  expect(writeText).toHaveBeenLastCalledWith('María Fernanda de los Ángeles Pérez Soto');
  expect(screen.queryByRole('button', { name: 'Copy email' })).not.toBeInTheDocument();
});

it('opens the payment link apart, and says where it leads', () => {
  render(<PaymentLink details={{ payment_link: details.payment_link }} t={es.payment} />);
  const link = screen.getByRole('link', { name: /Pagar con el link/ });
  expect(link).toHaveTextContent('pagos.fintoc.com');
  expect(link).toHaveAttribute('href', 'https://pagos.fintoc.com/ana');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

it('shows nothing without details, nor a link that is not safe', () => {
  const { container, rerender } = render(<><HowToPay details={{}} payer="Ana" t={es.payment} /><CopyDetails details={{}} t={es.payment} /></>);
  expect(container).toBeEmptyDOMElement();
  rerender(<PaymentLink details={{ payment_link: 'javascript:alert(1)' }} t={es.payment} />);
  expect(container).toBeEmptyDOMElement();
});
