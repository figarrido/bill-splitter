import type { ErrorCode, PaymentDetails } from '@/types/index';

type PaymentField = keyof PaymentDetails;
export type TransferField = Exclude<PaymentField, 'payment_link'>;

const BANCO_ESTADO = 'BancoEstado';

/**
 * Where people in Chile have an account: the CMF's registers of banks and of prepaid card issuers (December 2026), under
 * the names people know, plus Coopeuch and BCI's MACH. Banco Security, part of BICE since November 2025, is what its customers still call it.
 */
export const BANKS = [
  'Banco BICE', 'Banco Consorcio', 'Banco de Chile', BANCO_ESTADO, 'Banco Falabella', 'Banco Internacional', 'Banco Itaú', 'Banco Ripley',
  'Banco Santander', 'Banco Security', 'BCI', 'Coopeuch', 'Copec Pay', 'Global66', 'MACH', 'Mercado Pago', 'Prepago Los Héroes', 'Scotiabank',
  'Tapp Caja Los Andes', 'Tenpo',
];

/** Stored under the key. Banks name them in Spanish, whatever the page's language. */
export const ACCOUNT_TYPES = new Map([
  ['checking', 'Cuenta Corriente'],
  ['sight', 'Cuenta Vista'],
  ['rut', 'Cuenta RUT'],
  ['savings', 'Cuenta de Ahorro'],
]);

/** The block's lines, in the order bank apps read them; always in Spanish. */
const LINES: [TransferField, string][] = [
  ['transfer_name', 'Nombre'],
  ['transfer_rut', 'RUT'],
  ['transfer_bank', 'Banco'],
  ['transfer_account_type', 'Tipo de cuenta'],
  ['transfer_account_number', 'Número de cuenta'],
  ['transfer_email', 'Correo'],
];

/** The digit, or K, that goes with a RUT's number: its digits from the right times 2 to 7, over and over, modulo 11. */
function checkDigit(number: string): string {
  const sum = Array.from(number).reverse().reduce((total, digit, i) => total + Number(digit) * (2 + (i % 6)), 0);
  return '0K987654321'[sum % 11];
}

/** In any usual form, to the one stored: "12345678-5". */
function readRut(text: string): string | undefined {
  const [, number, check] = /^0*([1-9]\d{5,7})([\dK])$/.exec(text.toUpperCase().replace(/[\s.\-–]/g, '')) ?? [];
  return number && checkDigit(number) === check ? `${number}-${check}` : undefined;
}

export const formatRut = (rut: string) => rut.replace(/\B(?=(\d{3})+-)/g, '.');

/** Only https and a real domain, and no user or password: "https://bank.cl@evil.com" leads to evil.com. */
function readLink(text: string): string | undefined {
  const url = URL.canParse(text) ? new URL(text) : undefined;
  const safe = url?.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.');
  return safe && !/\s/.test(text) && url.href.length <= 500 ? url.href : undefined;
}

const line = (max: number) => (text: string) => (text.length <= max ? text : undefined);

/** From what was typed, trimmed and in one line, to what is stored; undefined when it is wrong. */
const READERS: Record<PaymentField, [(text: string) => string | undefined, ErrorCode]> = {
  payment_link: [readLink, 'invalidLink'],
  transfer_name: [line(100), 'invalidDetail'],
  transfer_rut: [readRut, 'invalidRut'],
  transfer_bank: [line(60), 'invalidDetail'],
  transfer_account_type: [(text) => (ACCOUNT_TYPES.has(text) ? text : undefined), 'invalidDetail'],
  transfer_account_number: [(text) => /^\d{1,20}$/.exec(text.replace(/\D/g, ''))?.[0], 'invalidDetail'],
  transfer_email: [(text) => (text.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text) ? text : undefined), 'invalidEmail'],
};
export const PAYMENT_FIELDS = Object.keys(READERS) as PaymentField[];

/** What to store of a text, null for nothing, or what is wrong with it. On the field and on the server, where it can be anything. */
export function readPaymentField(field: PaymentField, text: unknown): { value: string | null; error?: undefined } | { value?: undefined; error: ErrorCode } {
  const [read, error] = READERS[field];
  if (text !== null && typeof text !== 'string') {
    return { error };
  }
  // Control characters too: the database refuses them, and a line break would add a line to the block
  const typed = (text ?? '').replace(/[\s\x00-\x1f\x7f-\x9f]+/g, ' ').trim();
  const value = typed ? read(typed) : null;
  return value === undefined ? { error } : { value };
}

/** A Cuenta RUT's number is its RUT without the check digit. */
const rutAccount = ({ transfer_bank, transfer_account_type, transfer_rut }: PaymentDetails) =>
  transfer_bank === BANCO_ESTADO && transfer_account_type === 'rut' && transfer_rut ? transfer_rut.split('-')[0] : null;

/** The change, with a Cuenta RUT's number filled in, or taken back, as long as nobody typed another. */
export function fillAccountNumber(before: PaymentDetails, change: PaymentDetails): PaymentDetails {
  const typed = (before.transfer_account_number ?? null) !== rutAccount(before);
  const number = rutAccount({ ...before, ...change });
  return typed || 'transfer_account_number' in change || number === rutAccount(before) ? change : { ...change, transfer_account_number: number };
}

/** To about what a bank's form takes, between words when it can. */
export const cutName = (name: string) => (/^.{1,30}(?= |$)/u.exec(name) ?? /^.{0,30}/u.exec(name))?.[0] ?? '';

/** The transfer details that are there, as a person reads them, in the block's order. */
export function transferFields(details: PaymentDetails): { field: TransferField; label: string; value: string }[] {
  return LINES.flatMap(([field, label]) => {
    const stored = details[field];
    if (!stored) {
      return [];
    }
    const value = field === 'transfer_rut' ? formatRut(stored) : field === 'transfer_account_type' ? ACCOUNT_TYPES.get(stored) ?? stored : stored;
    return [{ field, label, value }];
  });
}

/** What "Copiar datos" copies, for a bank app to fill its form from. Empty without any. */
export const transferBlock = (details: PaymentDetails) =>
  transferFields(details).map(({ field, label, value }) => `${label}: ${field === 'transfer_name' ? cutName(value) : value}`).join('\n');
