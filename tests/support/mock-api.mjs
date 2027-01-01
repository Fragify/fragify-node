// @ts-check
import { createHmac, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';

/**
 * An imitation of the Fragify API with a test key. It keeps the rules that matter for a client: the
 * same Idempotency-Key and body give the same order, and a reference works once. Nothing in here is
 * real, and no money is involved.
 *
 * @typedef {Record<string, any>} Json
 * @typedef {{ status: number, body: string, headers: Record<string, string> }} Answer
 * @typedef {{ method: string, path: string, query: Record<string, string>,
 *   headers: import('node:http').IncomingHttpHeaders, text: string, body: Json }} Seen
 * @typedef {{ kind: string, key: string, digest: string, view: Json, polls: number }} Row
 * @typedef {(answer: Answer) => Answer | 'drop' | 'hang'} Trouble
 */

export const TEST_KEY = `fgm_test_0123456789.${'a'.repeat(43)}`;
const GIFT = { id: '5170145012310081615', emoji: '💝', stars: 15 };
const LIMITS = { perGiftStars: 1000, dailyStars: 10_000, leftTodayStars: 10_000 };

/** @param {number} status @param {Json} body @param {Record<string, string>} [headers] @returns {Answer} */
export const json = (status, body, headers = {}) => ({
  status,
  body: JSON.stringify(body),
  headers: { 'content-type': 'application/json', ...headers },
});
/** @param {number} status @param {string} code @param {Record<string, string>} [headers] */
export const refusal = (status, code, headers) =>
  json(
    status,
    {
      error: {
        code,
        message: `Test: ${code}`,
        retryable: ['TRANSFER_IN_PROGRESS', 'RATE_LIMITED', 'INTERNAL', 'UNAVAILABLE'].includes(
          code,
        ),
        requestId: 'request-1',
      },
    },
    headers,
  );

export class MockApi {
  /** Every request that arrived. @type {Seen[]} */
  seen = [];
  /** What goes wrong with the next answers, one entry for each. @type {Trouble[]} */
  troubles = [];
  /** @type {Row[]} */
  rows = [];
  #server = createServer((req, res) => {
    void this.#serve(req, res);
  });

  static async start() {
    const api = new MockApi();
    api.#server.listen(Number(process.env.PORT ?? 0), '127.0.0.1');
    await once(api.#server, 'listening');
    return api;
  }
  get baseURL() {
    const address = /** @type {import('node:net').AddressInfo} */ (this.#server.address());
    return `http://127.0.0.1:${String(address.port)}/api/v1`;
  }
  reset() {
    this.seen = [];
    this.troubles = [];
    this.rows = [];
  }
  async stop() {
    this.#server.closeAllConnections();
    this.#server.close();
    await once(this.#server, 'close');
  }

  /** @param {import('node:http').IncomingMessage} req @param {import('node:http').ServerResponse} res */
  async #serve(req, res) {
    const url = new URL(req.url ?? '/', 'http://mock');
    let text = '';
    for await (const chunk of req) text += String(chunk);
    /** @type {Seen} */
    const seen = {
      method: req.method ?? '',
      path: url.pathname.replace('/api/v1', ''),
      query: Object.fromEntries(url.searchParams),
      headers: req.headers,
      text,
      body: text ? JSON.parse(text) : {},
    };
    this.seen.push(seen);
    // The work is done first, so that an answer can get lost after an order was stored.
    const answer = this.#answer(seen);
    const outcome = this.troubles.shift()?.(answer) ?? answer;
    if (outcome === 'drop') return void req.socket.destroy();
    if (outcome === 'hang') return;
    res.writeHead(outcome.status, outcome.headers).end(outcome.body);
  }

  /** @param {Seen} seen @returns {Answer} */
  #answer({ method, path, query, headers, body }) {
    if (headers['x-api-key'] !== TEST_KEY) return refusal(401, 'UNAUTHENTICATED');
    const asOf = new Date().toISOString();
    const [, one, id] = /^(\/orders|\/gifts\/orders|\/transfers)(?:\/([^/]+))?$/.exec(path) ?? [];
    if (method === 'GET' && one) return id ? this.#one(one, id) : this.#list(one, query);
    switch (`${method} ${path}`) {
      case 'GET /balance':
        return json(200, {
          network: 'SIMULATED',
          currency: 'TON',
          availableNano: '1000000000000',
          purchaseHeldNano: '0',
          feeReservedNano: '0',
          asOf,
        });
      case 'GET /gifts/balance':
        return json(200, {
          stars: 100_000,
          account: { name: 'Test account', username: 'test_account' },
          limits: LIMITS,
          asOf,
        });
      case 'GET /gifts':
        return json(200, {
          account: { name: 'Test account', username: 'test_account', stars: 100_000 },
          limits: LIMITS,
          items: [
            {
              ...GIFT,
              available: true,
              remaining: null,
              kind: 'STANDARD',
              availability: 'AVAILABLE',
              occasion: null,
              feeNano: '2700000',
            },
          ],
        });
      case 'GET /products':
        return json(200, { items: PRODUCTS, refreshedAt: asOf });
      case 'POST /search':
        return json(200, search(body));
      case 'POST /quote': {
        const wrong = unacceptable(body);
        return wrong ?? json(200, { ...goods(body), ...quoted(body) });
      }
      case 'POST /purchase':
        return this.#store('/orders', headers['idempotency-key'], body);
      case 'POST /transfers':
        return this.#store('/transfers', headers['idempotency-key'], body);
      case 'POST /gifts/orders':
        return this.#store('/gifts/orders', body.reference, body);
      default:
        return refusal(404, 'NOT_FOUND');
    }
  }

  /** @param {string} kind @param {string | string[] | undefined} key @param {Json} body @returns {Answer} */
  #store(kind, key, body) {
    if (typeof key !== 'string' || !body.reference) return refusal(400, 'INVALID_REQUEST');
    const digest = JSON.stringify(body);
    const before = this.rows.find((row) => row.kind === kind && row.key === key);
    if (before)
      return before.digest === digest
        ? json(202, before.view)
        : refusal(409, kind === '/gifts/orders' ? 'REFERENCE_REUSED' : 'IDEMPOTENCY_KEY_REUSED');
    if (this.rows.some((row) => row.kind === kind && row.view.reference === body.reference))
      return refusal(409, 'REFERENCE_REUSED');
    const wrong = unacceptable(body);
    if (wrong) return wrong;
    const view = { ...viewOf(kind, body), ...common(body.reference) };
    this.rows.unshift({ kind, key, digest, view, polls: 0 });
    return json(202, view);
  }

  /** An order is finished when it is looked at for the second time. @param {string} kind @param {string} id */
  #one(kind, id) {
    const row = this.rows.find((r) => r.kind === kind && r.view.id === id);
    if (!row) return refusal(404, 'NOT_FOUND');
    row.polls++;
    if (row.polls > 1) {
      const fails = /fail/.test(row.digest);
      const good = kind === '/orders' ? 'COMPLETED' : 'SENT';
      row.view = {
        ...row.view,
        status: fails ? 'FAILED' : good,
        version: 2,
        completedAt: new Date().toISOString(),
        ...(kind === '/orders' ? { settlement: fails ? 'RELEASED' : 'CAPTURED' } : {}),
        ...(fails && kind !== '/transfers'
          ? { failureCode: kind === '/orders' ? 'DELIVERY_FAILED' : 'REFUSED' }
          : {}),
      };
    }
    return json(200, row.view);
  }

  /** @param {string} kind @param {Record<string, string>} query */
  #list(kind, { reference, status, cursor, limit = '25' }) {
    const all = this.rows
      .filter((row) => row.kind === kind)
      .map((row) => row.view)
      .filter((view) => reference === undefined || view.reference === reference)
      .filter((view) => status === undefined || view.status === status);
    const from = Number(cursor ?? 0);
    const to = from + Number(limit);
    return json(200, {
      items: all.slice(from, to),
      nextCursor: to < all.length ? String(to) : null,
    });
  }
}

const PREMIUM = [
  { months: 3, priceNano: '15000000000' },
  { months: 6, priceNano: '20000000000' },
  { months: 12, priceNano: '36000000000' },
];
const PRODUCTS = [
  {
    productType: 'STARS',
    available: true,
    minQuantity: 50,
    maxQuantity: 1_000_000,
    step: 1,
    quantities: null,
  },
  { productType: 'PREMIUM', available: true, options: PREMIUM },
  {
    productType: 'ADS',
    available: true,
    minAmountNano: '1000000000',
    maxAmountNano: '10000000000000',
    stepNano: '10000000',
    amountsNano: null,
  },
  { productType: 'NFT_GIFT', available: true, forwarding: true },
  {
    productType: 'STARS_GIVEAWAY',
    available: true,
    packages: [{ quantity: 500, priceNano: '10000000000' }],
  },
  { productType: 'PREMIUM_GIVEAWAY', available: true, options: PREMIUM, maxWinners: 1000 },
];

/** @param {Json} body */
const target = (body) =>
  String(
    body.recipientUsername ?? body.adsAccount ?? body.gift ?? body.channelUsername ?? '',
  ).toLowerCase();

/** @param {Json} body */
function unacceptable(body) {
  if (target(body).includes('notfound')) return refusal(422, 'INVALID_RECIPIENT');
  if (body.productType === 'STARS' && body.quantity < 50) return refusal(422, 'INVALID_QUANTITY');
  if (body.maxTotalNano !== undefined && BigInt(body.maxTotalNano) < price(body))
    return refusal(409, 'PRICE_CHANGED');
  return null;
}

/** @param {Json} body */
function price(body) {
  const star = 20_000_000n;
  const premium = BigInt(PREMIUM.find((o) => o.months === body.months)?.priceNano ?? 0);
  const goodsNano =
    {
      STARS: star * BigInt(body.quantity ?? 0),
      STARS_GIVEAWAY: star * BigInt(body.quantity ?? 0),
      PREMIUM: premium,
      PREMIUM_GIVEAWAY: premium * BigInt(body.winners ?? 0),
      ADS: BigInt(body.amountNano ?? 0),
    }[String(body.productType)] ?? 5_000_000_000n;
  return goodsNano + 50_000_000n;
}

/** @param {Json} body @returns {Json} */
function goods({ productType, recipientUsername, quantity, months, ...body }) {
  const { adsAccount, amountNano, channelUsername, winners } = body;
  const name = String(body.gift).split('/').at(-1) ?? '';
  const nft = {
    gift: name,
    giftUrl: `https://fragment.com/gift/${name}`,
    imageUrl: `https://nft.fragment.com/gift/${name}.medium.jpg`,
  };
  return {
    productType,
    ...(productType === 'NFT_GIFT' ? nft : {}),
    ...JSON.parse(
      JSON.stringify({
        recipientUsername: recipientUsername?.replace('@', '').toLowerCase(),
        quantity,
        months,
        adsAccount,
        amountNano,
        channelUsername,
        winners,
      }),
    ),
  };
}

/** @param {Json} body @returns {Json} */
function search(body) {
  const valid = !target(body).includes('notfound');
  return {
    ...goods(body),
    result: valid ? 'VALID' : 'INVALID',
    displayName: valid ? 'Test' : null,
    ...(body.productType === 'NFT_GIFT'
      ? {
          forSale: valid || null,
          priceNano: valid ? '5000000000' : null,
          attributes: valid ? [{ name: 'Model', value: 'Test', rarity: '1%' }] : [],
        }
      : {}),
  };
}

/** @param {Json} body */
const quoted = (body) => ({
  id: 'test_quote',
  provider: 'SIMULATION',
  totalNano: String(price(body)),
  networkFeeNano: '50000000',
  expiresAt: new Date(Date.now() + 300_000).toISOString(),
});

/** @param {string} reference */
const common = (reference) => ({
  id: randomUUID(),
  test: true,
  reference,
  version: 0,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  completedAt: null,
});

/** @param {string} kind @param {Json} body @returns {Json} */
function viewOf(kind, body) {
  if (kind === '/transfers')
    return {
      recipientWallet: body.recipientWallet,
      amountNano: body.amountNano,
      comment: body.comment ?? null,
      status: 'PENDING',
      maxNetworkFeeNano: '50000000',
      networkFeeNano: null,
      transactionHash: null,
      transactionUrl: null,
    };
  if (kind === '/gifts/orders')
    return {
      giftId: body.giftId,
      giftEmoji: GIFT.emoji,
      recipientUsername: body.recipientUsername,
      recipientName: 'Test',
      showSender: body.showSender ?? false,
      message: body.message ?? null,
      maxStars: body.maxStars,
      stars: GIFT.stars,
      feeNano: '2700000',
      status: 'PENDING',
      failureCode: null,
    };
  /** @type {Json} */
  const more = {
    STARS: { showSender: body.showSender ?? false },
    PREMIUM: { showSender: body.showSender ?? false },
    ADS: { adsAccountName: 'Test' },
    NFT_GIFT: {
      giftTitle: 'Test',
      forwarding: body.recipientWallet
        ? { recipientWallet: body.recipientWallet, status: 'WAITING', transactionUrl: null }
        : null,
    },
  };
  return {
    ...goods(body),
    ...(more[String(body.productType)] ?? { channelName: 'Test' }),
    totalNano: String(price(body)),
    status: 'CREATED',
    settlement: 'HELD',
    failureCode: null,
  };
}

/** Signs a webhook in the way that Fragify does. @param {string} secret @param {string} body */
export function signed(secret, body, time = Math.floor(Date.now() / 1000), id = 'event-1') {
  return {
    'content-type': 'application/json',
    'x-event-id': id,
    'x-timestamp': String(time),
    'x-signature': createHmac('sha256', secret)
      .update(`${String(time)}.${id}.${body}`)
      .digest('base64'),
  };
}
