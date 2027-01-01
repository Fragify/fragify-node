import type { HttpClient, RequestOptions } from '../http.js';
import type { NanoInput } from '../money.js';
import { amount, count, namesOf, optional, priceLimit, text } from '../params.js';
import type { IdempotencyNames, PriceLimit } from '../params.js';
import type {
  AdsAccountCheck,
  AdsOrder,
  AdsQuote,
  ChannelCheck,
  NftGiftCheck,
  NftGiftOrder,
  NftGiftQuote,
  PremiumGiveawayOrder,
  PremiumGiveawayQuote,
  PremiumOrder,
  PremiumQuote,
  ProductType,
  RecipientCheck,
  StarsGiveawayOrder,
  StarsGiveawayQuote,
  StarsOrder,
  StarsQuote,
} from '../types.js';

/** What every purchase has: the most you agree to pay, and your own name for it. */
export type PurchaseParams = PriceLimit & IdempotencyNames;
interface ShowSender {
  /** `true`: the recipient sees your name. Default: `false`. */
  showSender?: boolean;
}

type Fields = Record<string, unknown>;

/** The three steps that all products of Fragment share. Only the last one costs something. */
abstract class Purchases {
  readonly #http: HttpClient;
  protected abstract readonly productType: ProductType;
  constructor(http: HttpClient) {
    this.#http = http;
  }

  protected search<T>(target: Fields, options?: RequestOptions): Promise<T> {
    return this.#post('/search', target, options);
  }
  protected price<T>(goods: Fields, options?: RequestOptions): Promise<T> {
    return this.#post('/quote', goods, options);
  }
  protected purchase<T>(
    goods: Fields,
    params: PurchaseParams,
    options?: RequestOptions,
  ): Promise<T> {
    const order = namesOf(params);
    const body = { ...goods, reference: order.reference, ...priceLimit(params) };
    return this.#post('/purchase', body, options, order);
  }

  #post<T>(
    path: string,
    fields: Fields,
    options?: RequestOptions,
    order?: { reference: string; idempotencyKey: string },
  ): Promise<T> {
    const body = { productType: this.productType, ...fields };
    return this.#http.request({ method: 'POST', path, body, order }, options);
  }
}

// ------------------------------------------------------------------ Stars

export interface StarsQuoteParams {
  /** Telegram username of the recipient, with or without `@`. */
  username: string;
  /** Number of Stars. */
  amount: number;
}
export type StarsBuyParams = StarsQuoteParams & ShowSender & PurchaseParams;

const starsGoods = (params: StarsQuoteParams): Fields => ({
  recipientUsername: text('username', params.username),
  quantity: count('amount', params.amount),
});

export class StarsResource extends Purchases {
  protected readonly productType = 'STARS';

  /** Looks for the recipient. Optional: the purchase checks it again. */
  async check(username: string, options?: RequestOptions): Promise<RecipientCheck<'STARS'>> {
    return this.search({ recipientUsername: text('username', username) }, options);
  }
  /** The exact price for a few minutes. Optional, and reserves nothing. */
  async quote(params: StarsQuoteParams, options?: RequestOptions): Promise<StarsQuote> {
    return this.price(starsGoods(params), options);
  }
  /**
   * Buys Telegram Stars for a user. The answer means that the order was accepted. Only the status
   * `COMPLETED` means delivered, see `orders.wait`.
   */
  async buy(params: StarsBuyParams, options?: RequestOptions): Promise<StarsOrder> {
    const goods = { ...starsGoods(params), showSender: params.showSender };
    return this.purchase(goods, params, options);
  }
}

// ------------------------------------------------------------------ Premium

export interface PremiumQuoteParams {
  /** Telegram username of the recipient, with or without `@`. */
  username: string;
  /** Duration. `products.list` has those on sale, such as 3, 6 and 12. */
  months: number;
}
export type PremiumBuyParams = PremiumQuoteParams & ShowSender & PurchaseParams;

const premiumGoods = (params: PremiumQuoteParams): Fields => ({
  recipientUsername: text('username', params.username),
  months: count('months', params.months),
});

export class PremiumResource extends Purchases {
  protected readonly productType = 'PREMIUM';

  /** Looks for the recipient. Optional: the purchase checks it again. */
  async check(username: string, options?: RequestOptions): Promise<RecipientCheck<'PREMIUM'>> {
    return this.search({ recipientUsername: text('username', username) }, options);
  }
  /** The exact price for a few minutes. Optional, and reserves nothing. */
  async quote(params: PremiumQuoteParams, options?: RequestOptions): Promise<PremiumQuote> {
    return this.price(premiumGoods(params), options);
  }
  /**
   * Buys Telegram Premium for a user. The answer means that the order was accepted. Only the status
   * `COMPLETED` means delivered, see `orders.wait`.
   */
  async buy(params: PremiumBuyParams, options?: RequestOptions): Promise<PremiumOrder> {
    const goods = { ...premiumGoods(params), showSender: params.showSender };
    return this.purchase(goods, params, options);
  }
}

// ------------------------------------------------------------------ Telegram Ads

export interface AdsQuoteParams {
  /** Payment link of the ads account, `https://fragment.com/ads/pay?account=…`, or its code. */
  account: string;
  /** What the ads account gets, in nanotons and in steps of 0.01 TON, such as `toNano('5')`. */
  amountNano: NanoInput;
}
export type AdsTopUpParams = AdsQuoteParams & PurchaseParams;

const adsGoods = (params: AdsQuoteParams): Fields => ({
  adsAccount: text('account', params.account),
  amountNano: amount('amountNano', params.amountNano),
});

export class AdsResource extends Purchases {
  protected readonly productType = 'ADS';

  /** Looks for the ads account. Do this first, because a top-up cannot be taken back. */
  async check(account: string, options?: RequestOptions): Promise<AdsAccountCheck> {
    return this.search({ adsAccount: text('account', account) }, options);
  }
  /** The exact price for a few minutes. Optional, and reserves nothing. */
  async quote(params: AdsQuoteParams, options?: RequestOptions): Promise<AdsQuote> {
    return this.price(adsGoods(params), options);
  }
  /**
   * Adds funds to a Telegram Ads account. The price is the amount and the network fee, so leave
   * 0.05 TON for the network in `maxTotalNano`.
   */
  async topUp(params: AdsTopUpParams, options?: RequestOptions): Promise<AdsOrder> {
    return this.purchase(adsGoods(params), params, options);
  }
}

// ------------------------------------------------------------------ NFT gifts

export type NftGiftBuyParams = {
  /** Link of the gift, `https://fragment.com/gift/icecream-106934`, or the name in it. */
  gift: string;
  /**
   * The TON wallet that gets the gift, once it was bought. Without it, the gift stays in your
   * wallet at Fragify. Turn on automatic forwarding in the bot first. It cannot be taken back.
   */
  recipientWallet?: string;
} & PurchaseParams;

export class NftGiftsResource extends Purchases {
  protected readonly productType = 'NFT_GIFT';

  /** Price, picture and attributes of a gift, and whether it is for sale. */
  async check(gift: string, options?: RequestOptions): Promise<NftGiftCheck> {
    return this.search({ gift: text('gift', gift) }, options);
  }
  /** The exact price for a few minutes. Optional, and reserves nothing. */
  async quote(params: { gift: string }, options?: RequestOptions): Promise<NftGiftQuote> {
    return this.price({ gift: text('gift', params.gift) }, options);
  }
  /**
   * Buys one NFT gift at its fixed price. With `recipientWallet`, `forwarding` in the order says
   * whether the gift has reached that wallet.
   */
  async buy(params: NftGiftBuyParams, options?: RequestOptions): Promise<NftGiftOrder> {
    const goods = {
      gift: text('gift', params.gift),
      recipientWallet: optional(text, 'recipientWallet', params.recipientWallet),
    };
    return this.purchase(goods, params, options);
  }
}

// ------------------------------------------------------------------ giveaways

export interface StarsGiveawayQuoteParams {
  /** Username of a public channel, or its link like `https://t.me/your_channel`. */
  channel: string;
  /** All Stars of the giveaway together. `products.list` has the packages. */
  amount: number;
  winners: number;
}
export type StarsGiveawayBuyParams = StarsGiveawayQuoteParams & PurchaseParams;

const starsGiveawayGoods = (params: StarsGiveawayQuoteParams): Fields => ({
  channelUsername: text('channel', params.channel),
  quantity: count('amount', params.amount),
  winners: count('winners', params.winners),
});

export class StarsGiveawaysResource extends Purchases {
  protected readonly productType = 'STARS_GIVEAWAY';

  /** Looks for the channel. Optional: the purchase checks it again. */
  async check(channel: string, options?: RequestOptions): Promise<ChannelCheck<'STARS_GIVEAWAY'>> {
    return this.search({ channelUsername: text('channel', channel) }, options);
  }
  /** The exact price for a few minutes. Optional, and reserves nothing. */
  async quote(
    params: StarsGiveawayQuoteParams,
    options?: RequestOptions,
  ): Promise<StarsGiveawayQuote> {
    return this.price(starsGiveawayGoods(params), options);
  }
  /**
   * Buys a prepaid Stars giveaway for a channel. After `COMPLETED`, an admin of the channel starts
   * it in Telegram, under the boosts of the channel. Telegram picks the winners.
   */
  async buy(params: StarsGiveawayBuyParams, options?: RequestOptions): Promise<StarsGiveawayOrder> {
    return this.purchase(starsGiveawayGoods(params), params, options);
  }
}

export interface PremiumGiveawayQuoteParams {
  /** Username of a public channel, or its link like `https://t.me/your_channel`. */
  channel: string;
  /** Duration of each subscription. */
  months: number;
  /** Each winner gets one subscription, and you pay for all of them. */
  winners: number;
}
export type PremiumGiveawayBuyParams = PremiumGiveawayQuoteParams & PurchaseParams;

const premiumGiveawayGoods = (params: PremiumGiveawayQuoteParams): Fields => ({
  channelUsername: text('channel', params.channel),
  months: count('months', params.months),
  winners: count('winners', params.winners),
});

export class PremiumGiveawaysResource extends Purchases {
  protected readonly productType = 'PREMIUM_GIVEAWAY';

  /** Looks for the channel. Optional: the purchase checks it again. */
  async check(
    channel: string,
    options?: RequestOptions,
  ): Promise<ChannelCheck<'PREMIUM_GIVEAWAY'>> {
    return this.search({ channelUsername: text('channel', channel) }, options);
  }
  /** The exact price for a few minutes. Optional, and reserves nothing. */
  async quote(
    params: PremiumGiveawayQuoteParams,
    options?: RequestOptions,
  ): Promise<PremiumGiveawayQuote> {
    return this.price(premiumGiveawayGoods(params), options);
  }
  /**
   * Buys a prepaid Premium giveaway for a channel. After `COMPLETED`, an admin of the channel
   * starts it in Telegram, under the boosts of the channel. Telegram picks the winners.
   */
  async buy(
    params: PremiumGiveawayBuyParams,
    options?: RequestOptions,
  ): Promise<PremiumGiveawayOrder> {
    return this.purchase(premiumGiveawayGoods(params), params, options);
  }
}

export class GiveawaysResource {
  /** The winners share the Stars of one package. */
  readonly stars: StarsGiveawaysResource;
  /** Each winner gets one Premium subscription. */
  readonly premium: PremiumGiveawaysResource;
  constructor(http: HttpClient) {
    this.stars = new StarsGiveawaysResource(http);
    this.premium = new PremiumGiveawaysResource(http);
  }
}
