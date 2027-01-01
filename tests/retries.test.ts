import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  APIConnectionError,
  APIError,
  APITimeoutError,
  AuthenticationError,
  BadRequestError,
  ConflictError,
  InvalidResponseError,
  NotFoundError,
  PermissionDeniedError,
  RateLimitError,
  RequestAbortedError,
  ServerError,
  UnprocessableRequestError,
  toNano,
} from '../src/index.js';
import { json, refusal } from './support/mock-api.mjs';
import { refused, world } from './support/world.js';

const w = world();
const { client } = w;
const order = { username: 'example', amount: 100, maxTotalNano: toNano('3') };
const buy = (options = {}) => client().stars.buy({ ...order, reference: 'order-1' }, options);

/** Real time would make these tests slow. What was waited for is kept. */
const waits = vi.hoisted((): number[] => []);
vi.mock('../src/sleep.js', () => ({
  sleep: (ms: number) => {
    waits.push(ms);
    return Promise.resolve(true);
  },
}));
beforeEach(() => {
  waits.length = 0;
});

describe('errors of the API', () => {
  it.each([
    [400, 'INVALID_REQUEST', BadRequestError],
    [401, 'UNAUTHENTICATED', AuthenticationError],
    [403, 'IP_NOT_ALLOWED', PermissionDeniedError],
    [404, 'NOT_FOUND', NotFoundError],
    [409, 'PRICE_CHANGED', ConflictError],
    [418, 'SOMETHING_NEW', APIError],
    [422, 'INSUFFICIENT_FUNDS', UnprocessableRequestError],
  ])('%i %s is not repeated', async (status, code, type) => {
    w.api.troubles = [() => refusal(status, code)];
    const error = await refused(client().balance.get(), type);
    expect(error).toMatchObject({
      name: type.name,
      status,
      code,
      message: `Test: ${code}`,
      retryable: false,
      requestId: 'request-1',
      outcomeUnknown: false,
    });
    expect(w.api.seen).toHaveLength(1);
  });

  it('does not follow a redirect, which would take the key along', async () => {
    w.api.troubles = [() => ({ status: 302, body: '', headers: { location: '/elsewhere' } })];
    const error = await refused(client().balance.get(), APIError);
    expect(error).toMatchObject({ status: 302, code: 'UNKNOWN' });
    expect(w.api.seen).toHaveLength(1);
  });
});

describe('a request is sent again', () => {
  it.each([
    ['a lost connection', () => 'drop' as const],
    ['500', () => refusal(500, 'INTERNAL')],
    ['502 from a proxy', () => ({ status: 502, body: '<html>', headers: {} })],
    ['429', () => refusal(429, 'RATE_LIMITED', { 'retry-after': '7' })],
  ])('after %s', async (_, trouble) => {
    w.api.troubles = [trouble, trouble];
    expect((await client().balance.get()).currency).toBe('TON');
    expect(w.api.seen).toHaveLength(3);
  });

  it('waits longer each time, or as long as the server says', async () => {
    w.api.troubles = [
      () => 'drop',
      () => 'drop',
      () => refusal(429, 'RATE_LIMITED', { 'retry-after': '7' }),
    ];
    await client({ maxRetries: 3 }).balance.get();
    const [one = 0, two = 0, three = 0] = waits;
    expect(one).toBeGreaterThanOrEqual(250);
    expect(one).toBeLessThanOrEqual(500);
    expect(two).toBeGreaterThanOrEqual(500);
    expect(two).toBeLessThanOrEqual(1000);
    expect(three).toBe(7000);
  });

  it('but not when the server wants a long pause', async () => {
    w.api.troubles = [() => refusal(503, 'UNAVAILABLE', { 'retry-after': '30' })];
    const error = await refused(client().balance.get(), ServerError);
    expect(error).toMatchObject({ retryable: true, retryAfter: 30 });
    expect(w.api.seen).toHaveLength(1);
  });

  it('only as often as you want', async () => {
    w.api.troubles = Array.from({ length: 9 }, () => () => refusal(429, 'RATE_LIMITED'));
    await refused(client({ maxRetries: 1 }).balance.get(), RateLimitError);
    expect(w.api.seen).toHaveLength(2);
    await refused(client().balance.get({ maxRetries: 0 }), RateLimitError);
    expect(w.api.seen).toHaveLength(3);
  });
});

describe('a purchase', () => {
  it('whose answer was lost is sent again as it was, and bought once', async () => {
    w.api.troubles = [() => 'drop', () => ({ status: 504, body: '', headers: {} })];
    const bought = await buy();
    expect(w.api.seen).toHaveLength(3);
    expect(new Set(w.api.seen.map((s) => s.text)).size).toBe(1);
    expect(new Set(w.api.seen.map((s) => s.headers['idempotency-key']))).toEqual(
      new Set(['order-1']),
    );
    expect(w.api.rows).toHaveLength(1);
    expect(bought.id).toBe(w.api.rows[0]?.view.id);
  });

  it('keeps the same made-up reference in every attempt', async () => {
    w.api.troubles = [() => 'drop'];
    await client().stars.buy(order);
    expect(new Set(w.api.seen.map((s) => s.headers['idempotency-key'])).size).toBe(1);
    expect(w.api.rows).toHaveLength(1);
  });

  it('that never got an answer says so, and how to go on', async () => {
    w.api.troubles = Array.from({ length: 3 }, () => () => 'drop' as const);
    const error = await refused(buy(), APIConnectionError);
    expect(error).toMatchObject({ reference: 'order-1', outcomeUnknown: true });
    expect(error.message).toMatch(/not known.*"order-1".*same reference/);
    expect((await client().orders.find(error.reference ?? ''))?.status).toBe('CREATED');
    await buy();
    expect(w.api.rows).toHaveLength(1);
  });

  it('stays unclear when only a later attempt was refused', async () => {
    w.api.troubles = [() => 'drop', () => refusal(401, 'UNAUTHENTICATED')];
    expect(await refused(buy(), AuthenticationError)).toMatchObject({ outcomeUnknown: true });
  });

  it('that was refused is clear, and not repeated', async () => {
    const error = await refused(
      client().stars.buy({ ...order, maxTotalNano: 1n, reference: 'order-1' }),
      ConflictError,
    );
    expect(error).toMatchObject({
      code: 'PRICE_CHANGED',
      reference: 'order-1',
      outcomeUnknown: false,
      message: 'Test: PRICE_CHANGED',
    });
    expect(w.api.seen).toHaveLength(1);
  });

  it('cannot be made twice with one reference', async () => {
    await buy();
    const other = { ...order, amount: 200, maxTotalNano: toNano('9'), reference: 'order-1' };
    expect(await refused(client().stars.buy(other), ConflictError)).toMatchObject({
      code: 'IDEMPOTENCY_KEY_REUSED',
    });
    expect(
      await refused(client().stars.buy({ ...other, idempotencyKey: 'other' }), ConflictError),
    ).toMatchObject({ code: 'REFERENCE_REUSED' });
    expect(w.api.rows).toHaveLength(1);
  });

  it.each(['', '<html>', '[]', 'null', '{"id":'])(
    'with the unreadable answer %j is unclear',
    async (body) => {
      w.api.troubles = [() => ({ status: 202, body, headers: {} })];
      const error = await refused(buy(), InvalidResponseError);
      expect(error.outcomeUnknown).toBe(true);
      expect(w.api.seen).toHaveLength(1);
    },
  );
});

describe('gifts and transfers', () => {
  it('are sent again in the same safe way', async () => {
    const wallet = 'UQYOUR_CUSTOMERS_TON_WALLET_ADDRESS_HERE________';
    w.api.troubles = [() => 'drop'];
    await client().gifts.send({ giftId: '5170145012310081615', username: 'example', maxStars: 15 });
    w.api.troubles = [() => 'drop'];
    await client().transfers.send({ recipientWallet: wallet, amountNano: toNano('1') });
    expect(w.api.seen).toHaveLength(4);
    expect(new Set(w.api.seen.map((s) => s.text)).size).toBe(2);
    expect(w.api.rows.map((r) => r.kind)).toEqual(['/transfers', '/gifts/orders']);
  });

  it('give the transfer before them some seconds', async () => {
    w.api.troubles = [() => refusal(409, 'TRANSFER_IN_PROGRESS')];
    // This answer means that nothing was stored.
    const send = client().transfers.send({
      recipientWallet: 'UQYOUR_CUSTOMERS_TON_WALLET_ADDRESS_HERE________',
      amountNano: toNano('1'),
      reference: 'transfer-1',
    });
    expect((await send).status).toBe('PENDING');
    expect(waits).toHaveLength(1);
    expect(waits[0]).toBeGreaterThanOrEqual(2000);
  });
});

describe('time', () => {
  it('runs out', async () => {
    w.api.troubles = [() => 'hang'];
    const error = await refused(buy({ timeout: 50, maxRetries: 0 }), APITimeoutError);
    expect(error).toBeInstanceOf(APIConnectionError);
    expect(error).toMatchObject({ outcomeUnknown: true });
    expect(error.message).toMatch(/50 ms/);
  });

  it('is measured for each attempt', async () => {
    w.api.troubles = [() => 'hang', () => 'hang'];
    expect((await buy({ timeout: 100 })).reference).toBe('order-1');
    expect(w.api.seen).toHaveLength(3);
  });

  it('can be ended by you, and then nothing is repeated', async () => {
    w.api.troubles = [() => 'hang'];
    const controller = new AbortController();
    const buying = buy({ signal: controller.signal });
    await vi.waitFor(() => {
      expect(w.api.seen).toHaveLength(1);
    });
    controller.abort();
    expect(await refused(buying, RequestAbortedError)).toMatchObject({ outcomeUnknown: true });
    expect(w.api.seen).toHaveLength(1);
  });
});

it('passes new fields and codes on', async () => {
  w.api.troubles = [(answer) => json(200, { ...(JSON.parse(answer.body) as object), later: 1 })];
  expect(await client().balance.get()).toHaveProperty('later', 1);
});
