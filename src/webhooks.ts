import { createHmac, timingSafeEqual } from 'node:crypto';
import { InvalidArgumentError, WebhookVerificationError } from './errors.js';
import type { WebhookEvent } from './types.js';

export type WebhookHeaders = Headers | Record<string, string | string[] | undefined>;

export interface VerifyWebhookOptions {
  /** The signing secret from the Mini App. Default: `FRAGIFY_WEBHOOK_SECRET`. */
  secret?: string;
  /** How many seconds old or early a webhook may be. Default: 300. */
  tolerance?: number;
}

/**
 * Makes sure that a webhook is from Fragify and returns its event.
 *
 * @param rawBody The body exactly as it arrived. JSON that was parsed and written again is not the
 * same and will be refused.
 * @param headers The headers of the request.
 * @throws {WebhookVerificationError} It is not genuine, or too old. Answer with 400 and ignore it.
 */
export function verifyWebhook(
  rawBody: string | Uint8Array,
  headers: WebhookHeaders,
  { secret = process.env.FRAGIFY_WEBHOOK_SECRET, tolerance = 300 }: VerifyWebhookOptions = {},
): WebhookEvent {
  if (!secret)
    throw new InvalidArgumentError(
      'The signing secret is missing. Pass it as secret, or set FRAGIFY_WEBHOOK_SECRET',
    );
  if (typeof rawBody !== 'string' && !(rawBody instanceof Uint8Array))
    throw new InvalidArgumentError(
      'rawBody must be the body as it arrived, as text or bytes, and not parsed JSON',
    );
  if (!Number.isFinite(tolerance) || tolerance <= 0)
    throw new InvalidArgumentError('tolerance must be a positive number of seconds');

  const time = header(headers, 'x-timestamp');
  const id = header(headers, 'x-event-id');
  const given = Buffer.from(header(headers, 'x-signature'));
  const wanted = Buffer.from(
    createHmac('sha256', secret).update(`${time}.${id}.`).update(rawBody).digest('base64'),
  );
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted))
    throw new WebhookVerificationError(
      'The signature does not match. Check the secret, and that the body was not changed',
    );
  if (!/^\d+$/.test(time) || Math.abs(Date.now() / 1000 - Number(time)) > tolerance)
    throw new WebhookVerificationError(
      `The webhook is more than ${tolerance} seconds old or early`,
    );

  let event: unknown;
  try {
    event = JSON.parse(typeof rawBody === 'string' ? rawBody : new TextDecoder().decode(rawBody));
  } catch (cause) {
    throw new WebhookVerificationError('The body is not JSON', { cause });
  }
  if (typeof event !== 'object' || event === null || !('type' in event))
    throw new WebhookVerificationError('The body is not an event');
  return event as WebhookEvent;
}

function header(headers: WebhookHeaders, name: string): string {
  const value =
    headers instanceof Headers
      ? headers.get(name)
      : Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1];
  if (typeof value === 'string' && value !== '') return value;
  throw new WebhookVerificationError(`The header ${name} is missing`);
}
