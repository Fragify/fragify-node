import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  InvalidArgumentError,
  WebhookVerificationError,
  verifyWebhook,
  type WebhookHeaders,
} from '../src/index.js';
import { signed } from './support/mock-api.mjs';

const secret = 'mcs_not_a_real_secret';
const event = {
  type: 'order.changed',
  orderId: '7d9f3a52-8c1e-4b7a-9f60-2f1c5f0f7a11',
  reference: 'سفارش-1',
  version: 9,
  status: 'COMPLETED',
  eventId: 'event-1',
  occurredAt: '2027-01-01T10:00:00.000Z',
};
const body = JSON.stringify(event);
const now = () => Math.floor(Date.now() / 1000);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('a webhook', () => {
  it('matches a signature that was calculated elsewhere', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_798_797_600_000);
    const headers = {
      'x-event-id': 'event-1',
      'x-timestamp': '1798797600',
      'x-signature': 'jFo13GGqnFcrOMqcOId6n04EbHO1q3MIolzHuicodZI=',
    };
    expect(verifyWebhook('{"type":"webhook.test"}', headers, { secret }).type).toBe('webhook.test');
    vi.restoreAllMocks();
  });

  it('is accepted as text and as bytes, with every kind of headers', () => {
    const headers = signed(secret, body);
    const upper = Object.fromEntries(
      Object.entries(headers).map(([name, value]) => [name.toUpperCase(), value]),
    );
    for (const raw of [body, Buffer.from(body), new TextEncoder().encode(body)])
      for (const form of [headers, upper, new Headers(headers)] as WebhookHeaders[])
        expect(verifyWebhook(raw, form, { secret })).toEqual(event);
  });

  it('finds its secret in the environment', () => {
    vi.stubEnv('FRAGIFY_WEBHOOK_SECRET', secret);
    expect(verifyWebhook(body, signed(secret, body))).toEqual(event);
    vi.stubEnv('FRAGIFY_WEBHOOK_SECRET', '');
    expect(() => verifyWebhook(body, signed(secret, body))).toThrow(InvalidArgumentError);
  });

  it.each<[string, string, WebhookHeaders]>([
    ['another secret', body, signed('mcs_other', body)],
    ['a changed body', body.replace('COMPLETED', 'FAILED'), signed(secret, body)],
    ['a body that was written again', JSON.stringify(event, null, 2), signed(secret, body)],
    ['another event id', body, { ...signed(secret, body), 'x-event-id': 'event-2' }],
    ['another time', body, { ...signed(secret, body), 'x-timestamp': String(now() + 1) }],
    ['a short signature', body, { ...signed(secret, body), 'x-signature': 'abc' }],
    ['no signature', body, { ...signed(secret, body), 'x-signature': undefined }],
    ['no headers', body, {}],
    ['an old time', body, signed(secret, body, now() - 301)],
    ['a time to come', body, signed(secret, body, now() + 302)],
    ['a time that is none', body, signed(secret, body, NaN)],
    ['no JSON', 'hello', signed(secret, 'hello')],
    ['no event', '[]', signed(secret, '[]')],
  ])('is refused with %s', (_, raw, headers) => {
    expect(() => verifyWebhook(raw, headers, { secret })).toThrow(WebhookVerificationError);
  });

  it('can be older when you allow it', () => {
    const headers = signed(secret, body, now() - 900);
    expect(verifyWebhook(body, headers, { secret, tolerance: 1000 })).toEqual(event);
    expect(() => verifyWebhook(body, headers, { secret, tolerance: NaN })).toThrow(/tolerance/);
  });

  it('needs the body as it arrived', () => {
    expect(() => verifyWebhook(event as never, signed(secret, body), { secret })).toThrow(
      /not parsed JSON/,
    );
  });
});
