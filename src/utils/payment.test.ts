import { expect, it } from 'vitest';

import { cutName, fillAccountNumber, formatRut, readPaymentField, transferBlock, transferFields } from './payment';

import type { PaymentDetails } from '@/types/index';

const juana: PaymentDetails = {
  payment_link: 'https://fintoc.com/juana',
  transfer_name: 'Juana Pérez Soto',
  transfer_rut: '12345678-5',
  transfer_bank: 'Banco de Chile',
  transfer_account_type: 'checking',
  transfer_account_number: '1234567890',
  transfer_email: 'juana@example.com',
};
const read = (field: keyof PaymentDetails, text: unknown) => {
  const result = readPaymentField(field, text);
  return result.error ?? result.value;
};

it.each([
  ['12345678-5', '12345678-5'],
  ['12.345.678-5', '12345678-5'],
  ['123456785', '12345678-5'],
  [' 12 345 678 - 5 ', '12345678-5'],
  ['12.345.678–5', '12345678-5'],
  ['10000013-k', '10000013-K'],
  ['10.000.013-K', '10000013-K'],
  ['10000013K', '10000013-K'],
  ['7.654.321-6', '7654321-6'],
  ['999999-K', '999999-K'],
  ['11.111.111-1', '11111111-1'],
  ['10000004-0', '10000004-0'],
  ['012345678-5', '12345678-5'],
])('takes the RUT %s', (typed, stored) => {
  expect(read('transfer_rut', typed)).toBe(stored);
});

it.each(['12345678-4', '12.345.678-K', '10000013-1', '10000013-0', '10000004-K', '12345678', '1-9', '123456789012', 'K', '12K45678-5', '12.345.678-5 x', 'hola'])('refuses the RUT %s', (typed) => {
  expect(read('transfer_rut', typed)).toBe('invalidRut');
});

it('shows a RUT with its dots', () => {
  expect(['12345678-5', '7654321-6', '999999-K'].map(formatRut)).toEqual(['12.345.678-5', '7.654.321-6', '999.999-K']);
});

it.each([
  ['https://fintoc.com/juana?monto=1', 'https://fintoc.com/juana?monto=1'],
  [' HTTPS://Fintoc.com ', 'https://fintoc.com/'],
  // The letter that looks like an "o" is not one: its real address shows
  ['https://fintоc.com', 'https://xn--fintc-mye.com/'],
])('takes the link %s', (typed, stored) => {
  expect(read('payment_link', typed)).toBe(stored);
});

it.each([
  'http://fintoc.com', 'javascript:alert(1)', 'data:text/html,x', 'fintoc.com/juana', 'https://', 'https://fintoc', 'https://ana@fintoc.com',
  'https://ana:key@fintoc.com', 'https://fintoc.com@evil.com', 'https:fintoc.com x', `https://fintoc.com/${'x'.repeat(500)}`,
])('refuses the link %s', (typed) => {
  expect(read('payment_link', typed)).toBe('invalidLink');
});

it('keeps the zeros of an account number and drops what is not a digit', () => {
  expect(read('transfer_account_number', '00-123.456 78')).toBe('0012345678');
  expect(read('transfer_account_number', '1'.repeat(21))).toBe('invalidDetail');
  expect(read('transfer_account_number', 'abc')).toBe('invalidDetail');
});

it('checks the rest, and takes an empty text as nothing', () => {
  expect(read('transfer_email', ' juana@example.com ')).toBe('juana@example.com');
  expect(['juana', 'juana@example', 'a b@example.com', `${'x'.repeat(250)}@a.cl`].map((text) => read('transfer_email', text))).toEqual(Array(4).fill('invalidEmail'));
  // A line break would add a line to the block
  expect(read('transfer_name', ' Juana\nRUT:  1-9 ')).toBe('Juana RUT: 1-9');
  expect(read('transfer_name', 'x'.repeat(101))).toBe('invalidDetail');
  expect(read('transfer_account_type', 'rut')).toBe('rut');
  expect(read('transfer_account_type', 'toString')).toBe('invalidDetail');
  expect(read('transfer_rut', ' ')).toBeNull();
  expect(read('payment_link', null)).toBeNull();
  expect(read('transfer_bank', { evil: true })).toBe('invalidDetail');
});

it('builds the block byte by byte: six lines, in Spanish, with nothing around them', () => {
  expect(transferBlock(juana)).toBe(
    'Nombre: Juana Pérez Soto\nRUT: 12.345.678-5\nBanco: Banco de Chile\nTipo de cuenta: Cuenta Corriente\nNúmero de cuenta: 1234567890\nCorreo: juana@example.com',
  );
});

it('leaves out what is empty', () => {
  expect(transferBlock({ ...juana, transfer_name: null, transfer_bank: undefined, transfer_email: null })).toBe(
    'RUT: 12.345.678-5\nTipo de cuenta: Cuenta Corriente\nNúmero de cuenta: 1234567890',
  );
  expect(transferBlock({ payment_link: juana.payment_link })).toBe('');
  expect(transferFields({})).toEqual([]);
});

it('cuts a long name between words when it can', () => {
  expect(cutName('María Fernanda de los Ángeles Pérez Soto')).toBe('María Fernanda de los Ángeles');
  expect(cutName('Juan Ignacio Rodríguez Alarcón')).toBe('Juan Ignacio Rodríguez Alarcón');
  expect(cutName('Wolfeschlegelsteinhausenbergerdorff')).toBe('Wolfeschlegelsteinhausenberger');
});

it("fills a Cuenta RUT's number with the RUT, unless another was typed, and takes it back", () => {
  const ana: PaymentDetails = { transfer_rut: '12345678-5', transfer_bank: 'BancoEstado' };
  const rut = { ...ana, transfer_account_type: 'rut', transfer_account_number: '12345678' };
  expect(fillAccountNumber(ana, { transfer_account_type: 'rut' })).toEqual({ transfer_account_type: 'rut', transfer_account_number: '12345678' });
  expect(fillAccountNumber(rut, { transfer_rut: '7654321-6' })).toMatchObject({ transfer_account_number: '7654321' });
  expect(fillAccountNumber(rut, { transfer_account_type: 'sight' })).toMatchObject({ transfer_account_number: null });
  // Typed or emptied by hand
  expect(fillAccountNumber({ ...rut, transfer_account_number: '99' }, { transfer_rut: '7654321-6' })).toEqual({ transfer_rut: '7654321-6' });
  expect(fillAccountNumber(rut, { transfer_account_number: '99' })).toEqual({ transfer_account_number: '99' });
  // Only BancoEstado has them
  expect(fillAccountNumber({ ...ana, transfer_bank: 'BCI' }, { transfer_account_type: 'rut' })).toEqual({ transfer_account_type: 'rut' });
});
