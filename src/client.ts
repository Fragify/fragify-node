import { InvalidArgumentError } from './errors.js';
import { HttpClient, milliseconds, retries } from './http.js';
import { BalanceResource, ProductsResource } from './resources/account.js';
import { GiftsResource } from './resources/gifts.js';
import { OrdersResource } from './resources/orders.js';
import {
  AdsResource,
  GiveawaysResource,
  NftGiftsResource,
  PremiumResource,
  StarsResource,
} from './resources/purchases.js';
import { TransfersResource } from './resources/transfers.js';

export interface FragifyOptions {
  /** Your API key. Default: `FRAGIFY_API_KEY`. A test key starts with `fgm_test_`. */
  apiKey?: string;
  /** Default: `FRAGIFY_BASE_URL`, or `https://fragify.dev/api/v1`. */
  baseURL?: string;
  /** Milliseconds to wait for each answer. Default: 30 seconds. */
  timeout?: number;
  /** How often a request is sent again when that is safe. Default: 2. */
  maxRetries?: number;
  /** Your own `fetch`, for example one that goes through a proxy. */
  fetch?: typeof globalThis.fetch;
}

const BASE_URL = 'https://fragify.dev/api/v1';

/**
 * The client of the Fragify API. Use it on servers only: whoever has the key can spend your balance.
 *
 * @example
 * const fragify = new Fragify({ apiKey: process.env.FRAGIFY_API_KEY });
 * const order = await fragify.stars.buy({
 *   username: 'example',
 *   amount: 100,
 *   maxTotalNano: toNano('2.5'),
 * });
 */
export class Fragify {
  /** `true`: the client has a test key, so nothing it does is real. */
  readonly isTest: boolean;

  /** Your GRAM (TON) balance. */
  readonly balance: BalanceResource;
  /** What is on sale. */
  readonly products: ProductsResource;
  /** Telegram Stars. */
  readonly stars: StarsResource;
  /** Telegram Premium. */
  readonly premium: PremiumResource;
  /** Funds for Telegram Ads. */
  readonly ads: AdsResource;
  /** NFT gifts from Fragment. */
  readonly nftGifts: NftGiftsResource;
  /** Stars and Premium giveaways for channels. */
  readonly giveaways: GiveawaysResource;
  /** Orders of everything above. */
  readonly orders: OrdersResource;
  /** Telegram gifts from your own Telegram account. */
  readonly gifts: GiftsResource;
  /** TON to other wallets. */
  readonly transfers: TransfersResource;

  constructor(options: FragifyOptions = {}) {
    const {
      apiKey = process.env.FRAGIFY_API_KEY,
      baseURL = process.env.FRAGIFY_BASE_URL || BASE_URL,
      timeout = 30_000,
      maxRetries = 2,
      fetch = globalThis.fetch,
    } = options;
    if (!apiKey)
      throw new InvalidArgumentError(
        'The API key is missing. Pass it as apiKey, or set FRAGIFY_API_KEY',
      );
    // Also keeps the key out of the error that an impossible header would cause.
    if (typeof apiKey !== 'string' || !/^[\x21-\x7e]+$/.test(apiKey))
      throw new InvalidArgumentError('The API key has characters that cannot be right');

    const http = new HttpClient({
      apiKey,
      baseURL: address(baseURL),
      timeout: milliseconds('timeout', timeout),
      maxRetries: retries(maxRetries),
      fetch: (url, init) => fetch(url, init),
    });
    this.isTest = apiKey.startsWith('fgm_test_');
    this.balance = new BalanceResource(http);
    this.products = new ProductsResource(http);
    this.stars = new StarsResource(http);
    this.premium = new PremiumResource(http);
    this.ads = new AdsResource(http);
    this.nftGifts = new NftGiftsResource(http);
    this.giveaways = new GiveawaysResource(http);
    this.orders = new OrdersResource(http);
    this.gifts = new GiftsResource(http);
    this.transfers = new TransfersResource(http);
  }
}

/** The key goes to this address, so it has to be encrypted, except on your own computer. */
function address(baseURL: string): string {
  const url = URL.canParse(baseURL) ? new URL(baseURL) : null;
  const local = url !== null && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
  if (url?.protocol === 'https:' || (url?.protocol === 'http:' && local))
    return baseURL.replace(/\/+$/, '');
  throw new InvalidArgumentError('baseURL must be an address that starts with https://');
}
