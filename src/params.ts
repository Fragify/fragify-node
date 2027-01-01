import { randomUUID } from 'node:crypto';
import { InvalidArgumentError } from './errors.js';
import { describe, nanoString, type NanoInput } from './money.js';

/**
 * Checks of arguments before anything is sent. They cover what has to be right for money to be
 * safe. The rest, such as how many Stars are on sale, is for the API to say.
 */

/** The most you agree to pay. One of the two is required: nothing above it is ever paid. */
export type PriceLimit =
  | {
      /** The most you agree to pay, in nanotons, such as `toNano('2.5')`. */
      maxTotalNano: NanoInput;
      /** The `id` of a quote that has not expired. */
      quoteId?: string;
    }
  | { quoteId: string; maxTotalNano?: NanoInput };

export interface OrderNames {
  /**
   * Your own name for this request, such as the number of an order in your shop: 1 to 64 letters,
   * digits or `. _ : -`. It works once, so sending it again never buys twice. Without it, a random
   * one is made, and you find it in the answer and in errors.
   */
  reference?: string;
}
export interface IdempotencyNames extends OrderNames {
  /** The `Idempotency-Key`. Without it, the `reference` is used, which is what you want. */
  idempotencyKey?: string;
}

const fail = (name: string, rule: string, value: unknown): never => {
  throw new InvalidArgumentError(
    `${name} ${value === undefined ? 'is required and ' : ''}must be ${rule}${value === undefined ? '' : `, but got ${describe(value)}`}`,
  );
};

export function text(name: string, value: string): string {
  return typeof value === 'string' && value.trim() !== ''
    ? value
    : fail(name, 'text that is not empty', value);
}

export function count(name: string, value: number): number {
  return Number.isSafeInteger(value) && value > 0
    ? value
    : fail(name, 'a positive whole number', value);
}

export function amount(name: string, value: NanoInput): string {
  const digits = nanoString(name, value);
  return digits === '0' ? fail(name, 'more than 0', value) : digits;
}

export function optional<V, R>(
  check: (name: string, value: V) => R,
  name: string,
  value: V | undefined,
): R | undefined {
  return value === undefined ? undefined : check(name, value);
}

export function priceLimit({ maxTotalNano, quoteId }: Partial<PriceLimit>): {
  maxTotalNano?: string;
  quoteId?: string;
} {
  if (maxTotalNano === undefined && quoteId === undefined)
    throw new InvalidArgumentError(
      "Say what you agree to pay: send maxTotalNano, such as toNano('2.5'), or the quoteId of a quote",
    );
  return {
    maxTotalNano: optional(amount, 'maxTotalNano', maxTotalNano),
    quoteId: optional(text, 'quoteId', quoteId),
  };
}

export function referenceOf({ reference }: OrderNames): string {
  if (reference === undefined) return `sdk-${randomUUID()}`;
  return typeof reference === 'string' && /^[\w.:-]{1,64}$/.test(reference)
    ? reference
    : fail('reference', '1 to 64 letters, digits or . _ : -', reference);
}

/** Both names of a request that spends. */
export function namesOf(names: IdempotencyNames): { reference: string; idempotencyKey: string } {
  const reference = referenceOf(names);
  const { idempotencyKey = reference } = names;
  if (typeof idempotencyKey !== 'string' || !/^[\x21-\x7e]{1,128}$/.test(idempotencyKey))
    return fail('idempotencyKey', '1 to 128 printable characters without spaces', idempotencyKey);
  return { reference, idempotencyKey };
}

export function utc(name: string, value: Date | string): string {
  const time = new Date(value);
  return Number.isNaN(time.getTime())
    ? fail(name, 'a Date or an ISO 8601 time', value)
    : time.toISOString();
}
