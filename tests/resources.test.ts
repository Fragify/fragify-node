import { describe, expect, it } from 'vitest';
import { InvalidArgumentError, NotFoundError, WaitTimeoutError, toNano } from '../src/index.js';
import { refused, world } from './support/world.js';

const WALLET = 'UQYOUR_CUSTOMERS_TON_WALLET_ADDRESS_HERE________';
const w = world();
const { client } = w;
const last = () => w.api.seen.at(-1);

describe('products of Fragment', () => {
  const max = { maxTotalNano: toNano('100'), reference: 'order-1' };
  const cases = [
    {
      name: 'stars',
      check: () => client().stars.check('@Example'),
      quote: () => client().stars.quote({ username: 'example', amount: 100 }),
      buy: () => client().stars.buy({ username: 'example', amount: 100, showSender: true, ...max }),
      target: { productType: 'STARS', recipientUsername: '@Example' },
      goods: { productType: 'STARS', recipientUsername: 'example', quantity: 100 },
      extra: { showSender: true },
    },
    {
      name: 'premium',
      check: () => client().premium.check('example'),
      quote: () => client().premium.quote({ username: 'example', months: 3 }),
      buy: () => client().premium.buy({ username: 'example', months: 3, ...max }),
      target: { productType: 'PREMIUM', recipientUsername: 'example' },
      goods: { productType: 'PREMIUM', recipientUsername: 'example', months: 3 },
      extra: {},
    },
    {
      name: 'ads',
      check: () => client().ads.check('YOUR_ADS_CODE_HERE'),
      quote: () => client().ads.quote({ account: 'YOUR_ADS_CODE_HERE', amountNano: toNano('5') }),
      buy: () =>
        client().ads.topUp({ account: 'YOUR_ADS_CODE_HERE', amountNano: '5000000000', ...max }),
      target: { productType: 'ADS', adsAccount: 'YOUR_ADS_CODE_HERE' },
      goods: { productType: 'ADS', adsAccount: 'YOUR_ADS_CODE_HERE', amountNano: '5000000000' },
      extra: {},
    },
    {
      name: 'nftGifts',
      check: () => client().nftGifts.check('icecream-106934'),
      quote: () => client().nftGifts.quote({ gift: 'icecream-106934' }),
      buy: () =>
        client().nftGifts.buy({ gift: 'icecream-106934', recipientWallet: WALLET, ...max }),
      target: { productType: 'NFT_GIFT', gift: 'icecream-106934' },
      goods: { productType: 'NFT_GIFT', gift: 'icecream-106934' },
      extra: { recipientWallet: WALLET },
    },
    {
      name: 'giveaways.stars',
      check: () => client().giveaways.stars.check('your_channel'),
      quote: () =>
        client().giveaways.stars.quote({ channel: 'your_channel', amount: 500, winners: 5 }),
      buy: () =>
        client().giveaways.stars.buy({ channel: 'your_channel', amount: 500, winners: 5, ...max }),
      target: { productType: 'STARS_GIVEAWAY', channelUsername: 'your_channel' },
      goods: {
        productType: 'STARS_GIVEAWAY',
        channelUsername: 'your_channel',
        quantity: 500,
        winners: 5,
      },
      extra: {},
    },
    {
      name: 'giveaways.premium',
      check: () => client().giveaways.premium.check('your_channel'),
      quote: () =>
        client().giveaways.premium.quote({ channel: 'your_channel', months: 3, winners: 2 }),
      buy: () =>
        client().giveaways.premium.buy({ channel: 'your_channel', months: 3, winners: 2, ...max }),
      target: { productType: 'PREMIUM_GIVEAWAY', channelUsername: 'your_channel' },
      goods: {
        productType: 'PREMIUM_GIVEAWAY',
        channelUsername: 'your_channel',
        months: 3,
        winners: 2,
      },
      extra: {},
    },
  ];

  it.each(cases)('$name: checks, quotes and buys', async ({ check, quote, buy, ...c }) => {
    expect(await check()).toMatchObject({ result: 'VALID', displayName: 'Test' });
    expect(last()).toMatchObject({ method: 'POST', path: '/search' });
    expect(last()?.body).toEqual(c.target);

    expect(await quote()).toMatchObject({ id: 'test_quote' });
    expect(last()).toMatchObject({ method: 'POST', path: '/quote' });
    expect(last()?.body).toEqual(c.goods);

    expect(await buy()).toMatchObject({ status: 'CREATED', reference: 'order-1', test: true });
    expect(last()).toMatchObject({ method: 'POST', path: '/purchase' });
    expect(last()?.headers['idempotency-key']).toBe('order-1');
    expect(last()?.body).toEqual({
      ...c.goods,
      ...c.extra,
      reference: 'order-1',
      maxTotalNano: '100000000000',
    });
  });

  it('buys at the price of a quote', async () => {
    const { stars } = client();
    const quote = await stars.quote({ username: 'example', amount: 100 });
    await stars.buy({ username: 'example', amount: 100, quoteId: quote.id, reference: 'q-1' });
    expect(last()?.body).toMatchObject({ quoteId: 'test_quote' });
    expect(last()?.body).not.toHaveProperty('maxTotalNano');
  });

  it('makes a reference when there is none, a new one for each purchase', async () => {
    const buy = () =>
      client().stars.buy({ username: 'example', amount: 100, maxTotalNano: toNano('3') });
    const [one, two] = [await buy(), await buy()];
    expect(one.reference).toMatch(/^sdk-[0-9a-f-]{36}$/);
    expect(two.reference).not.toBe(one.reference);
    expect(w.api.seen[0]?.headers['idempotency-key']).toBe(one.reference);
  });

  it('takes an Idempotency-Key of your own', async () => {
    const names = { reference: 'order-1', idempotencyKey: 'key/1' };
    await client().stars.buy({
      username: 'example',
      amount: 100,
      maxTotalNano: toNano('3'),
      ...names,
    });
    expect(last()?.headers['idempotency-key']).toBe('key/1');
  });
});

describe('arguments that cannot be right', () => {
  const good = { username: 'example', amount: 100, maxTotalNano: toNano('3') };
  it.each([
    ['no price', { maxTotalNano: undefined }, /agree to pay/],
    ['a price of 0', { maxTotalNano: 0n }, /more than 0/],
    ['a price as a number', { maxTotalNano: 2.5 }, /nanotons/],
    ['a price in TON', { maxTotalNano: '2.5' }, /nanotons/],
    ['no amount', { amount: undefined }, /amount is required/],
    ['half a Star', { amount: 0.5 }, /whole number/],
    ['an amount as text', { amount: '100' }, /whole number/],
    ['nobody', { username: ' ' }, /username/],
    ['a reference with a space', { reference: 'order 1' }, /reference/],
    ['a key with a space', { idempotencyKey: 'key 1' }, /idempotencyKey/],
  ])('%s: nothing is sent', async (_, wrong, message) => {
    const error = await refused(
      client().stars.buy({ ...good, ...wrong } as typeof good),
      InvalidArgumentError,
    );
    expect(error.message).toMatch(message);
    expect(w.api.seen).toHaveLength(0);
  });
});

describe('Telegram gifts', () => {
  it('lists, sends and finds them', async () => {
    const { gifts } = client();
    expect((await gifts.balance()).stars).toBe(100_000);
    const [gift] = (await gifts.list()).items;
    const sent = await gifts.send({
      giftId: gift?.id ?? '',
      username: 'example',
      maxStars: 15,
      message: 'Happy birthday!',
      maxFeeNano: '3000000',
      reference: 'gift-1',
    });
    expect(sent).toMatchObject({ status: 'PENDING', message: 'Happy birthday!' });
    expect(last()?.headers).not.toHaveProperty('idempotency-key');
    expect(last()?.body).toEqual({
      reference: 'gift-1',
      giftId: '5170145012310081615',
      recipientUsername: 'example',
      maxStars: 15,
      message: 'Happy birthday!',
      maxFeeNano: '3000000',
    });
    expect((await gifts.orders.find('gift-1'))?.id).toBe(sent.id);
    expect(await gifts.orders.wait(sent.id, { interval: 1 })).toMatchObject({ status: 'SENT' });
  });
});

describe('transfers', () => {
  it('sends TON and waits for the result', async () => {
    const { transfers } = client();
    const sent = await transfers.send({
      recipientWallet: WALLET,
      amountNano: toNano('1.5'),
      comment: 'Invoice 1001',
      reference: 'transfer-1',
    });
    expect(last()?.headers['idempotency-key']).toBe('transfer-1');
    expect(last()?.body).toEqual({
      reference: 'transfer-1',
      recipientWallet: WALLET,
      amountNano: '1500000000',
      comment: 'Invoice 1001',
    });
    expect(await transfers.wait(sent.id, { interval: 1 })).toMatchObject({ status: 'SENT' });
    await transfers.list({ status: 'SENT', limit: 10 });
    expect(last()?.query).toEqual({ status: 'SENT', limit: '10' });
  });
});

describe('orders', () => {
  const buy = (reference: string, username = 'example') =>
    client().stars.buy({ username, amount: 100, maxTotalNano: toNano('3'), reference });

  it('finds one by its reference, or nothing', async () => {
    const { id } = await buy('order-1');
    const { orders } = client();
    expect((await orders.get(id)).reference).toBe('order-1');
    expect((await orders.find('order-1'))?.id).toBe(id);
    expect(await orders.find('order-2')).toBeNull();
    expect(last()?.query).toEqual({ reference: 'order-2' });
  });

  it('keeps an id inside its place in the address', async () => {
    await refused(client().orders.get('../balance'), NotFoundError);
    expect(last()?.path).toBe('/orders/..%2Fbalance');
    await refused(client().orders.get(''), InvalidArgumentError);
  });

  it('reads one page, or all of them', async () => {
    for (const n of [1, 2, 3, 4, 5]) await buy(`order-${String(n)}`);
    const { orders } = client();
    const page = await orders.list({ limit: 2 });
    expect(page.items.map((o) => o.reference)).toEqual(['order-5', 'order-4']);
    expect(page.nextCursor).toBe('2');

    w.api.seen = [];
    const all: string[] = [];
    for await (const order of orders.iterate({ limit: 2 })) all.push(order.reference);
    expect(all).toEqual(['order-5', 'order-4', 'order-3', 'order-2', 'order-1']);
    expect(w.api.seen.map((s) => s.query.cursor)).toEqual([undefined, '2', '4']);
  });

  it('sends filters in the form of the API', async () => {
    await client().orders.list({
      status: 'COMPLETED',
      createdFrom: new Date('2027-01-01T00:00:00Z'),
      createdTo: '2027-01-02T03:30:00+03:30',
    });
    expect(last()?.query).toEqual({
      status: 'COMPLETED',
      createdFrom: '2027-01-01T00:00:00.000Z',
      createdTo: '2027-01-02T00:00:00.000Z',
    });
    await refused(client().orders.list({ createdFrom: 'yesterday' }), InvalidArgumentError);
  });

  it('waits for the end, good or bad', async () => {
    const [good, bad] = [await buy('order-1'), await buy('order-2', 'will_fail')];
    const { orders } = client();
    expect(await orders.wait(good.id, { interval: 1 })).toMatchObject({ status: 'COMPLETED' });
    expect(await orders.wait(bad.id, { interval: 1 })).toMatchObject({
      status: 'FAILED',
      settlement: 'RELEASED',
      failureCode: 'DELIVERY_FAILED',
    });
  });

  it('gives up waiting after a while, or when it is told to', async () => {
    const { id } = await buy('order-1');
    const error = await refused(
      client().orders.wait(id, { timeout: 20, interval: 50 }),
      WaitTimeoutError,
    );
    expect(error.message).toMatch(/Still CREATED/);

    const controller = new AbortController();
    setTimeout(() => {
      controller.abort();
    }, 20);
    const two = await buy('order-2');
    await expect(
      client().orders.wait(two.id, { interval: 5000, signal: controller.signal }),
    ).rejects.toThrow(/aborted/);
  });

  it('goes on waiting through a short trouble, and not through a real one', async () => {
    const { id } = await buy('order-1');
    w.api.troubles = [() => 'drop', () => 'drop'];
    const patient = client({ maxRetries: 0 });
    expect(await patient.orders.wait(id, { interval: 1 })).toMatchObject({ status: 'COMPLETED' });
    await refused(patient.orders.wait('unknown', { interval: 1 }), NotFoundError);
  });
});
