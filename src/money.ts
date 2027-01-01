import { InvalidArgumentError } from './errors.js';

/** An amount in nanotons: a `bigint`, or a string of digits. 1 TON is 1000000000 nanotons. */
export type NanoInput = bigint | string;

const DECIMALS = 9;

/**
 * Turns an amount in TON into nanotons, exactly.
 *
 * It takes a string, because a JavaScript number cannot hold every amount.
 *
 * @example
 * toNano('2.5'); // 2500000000n
 */
export function toNano(ton: string): bigint {
  const match = typeof ton === 'string' ? /^(\d+)(?:\.(\d+))?$/.exec(ton) : null;
  if (!match)
    throw new InvalidArgumentError(
      `toNano needs an amount in TON as a string, such as '2.5', but got ${describe(ton)}`,
    );
  const [, whole = '', fraction = ''] = match;
  if (fraction.length > DECIMALS)
    throw new InvalidArgumentError(`TON has ${DECIMALS} decimal places, but got '${ton}'`);
  return BigInt(whole + fraction.padEnd(DECIMALS, '0'));
}

/**
 * Turns nanotons into an amount in TON, exactly, as a string for people to read.
 *
 * @example
 * fromNano('2050000000'); // '2.05'
 */
export function fromNano(nano: NanoInput): string {
  const digits = nanoString('nano', nano).padStart(DECIMALS + 1, '0');
  const fraction = digits.slice(-DECIMALS).replace(/0+$/, '');
  return digits.slice(0, -DECIMALS) + (fraction && `.${fraction}`);
}

/** The form in which the API takes amounts. */
export function nanoString(name: string, value: NanoInput): string {
  if (typeof value === 'bigint' && value >= 0n) return value.toString();
  if (typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value)) return value;
  throw new InvalidArgumentError(
    `${name} must be whole nanotons as a bigint or a string of digits, such as toNano('2.5'), but got ${describe(value)}`,
  );
}

export function describe(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'bigint') return `${value}n`;
  if (value === null || typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  return typeof value;
}
