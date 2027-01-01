import type { HttpClient, RequestOptions } from '../http.js';
import { nanoString, type NanoInput } from '../money.js';
import { count, optional, referenceOf, text, type OrderNames } from '../params.js';
import type { GiftBalance, GiftList, GiftOrder } from '../types.js';
import { History } from './history.js';

export interface GiftSendParams extends OrderNames {
  /** The `id` of a gift from `gifts.list`. */
  giftId: string;
  /** Telegram username of the recipient, with or without `@`. */
  username: string;
  /** The most Stars you agree to pay. */
  maxStars: number;
  /** Your words to the recipient. Plain text, up to 128 characters. */
  message?: string;
  /** `true`: everybody who sees the gift sees your name. Default: only the recipient does. */
  showSender?: boolean;
  /** The highest service fee you agree to, in nanotons. Default: the fee of that moment. */
  maxFeeNano?: NanoInput;
}

/** Gifts that you have sent. */
export class GiftOrdersResource extends History<GiftOrder> {
  protected readonly path = '/gifts/orders';
  protected readonly final = ['SENT', 'FAILED', 'REVIEW'] as const;
}

/** Telegram gifts, sent from your own connected Telegram account and paid with its Stars. */
export class GiftsResource {
  readonly #http: HttpClient;
  readonly orders: GiftOrdersResource;
  constructor(http: HttpClient) {
    this.#http = http;
    this.orders = new GiftOrdersResource(http);
  }

  /** The gifts you can send, each with its price in Stars and the service fee. */
  list(options?: RequestOptions): Promise<GiftList> {
    return this.#http.request({ method: 'GET', path: '/gifts' }, options);
  }

  /** The Stars of the connected Telegram account, and what the limits still allow today. */
  balance(options?: RequestOptions): Promise<GiftBalance> {
    return this.#http.request({ method: 'GET', path: '/gifts/balance' }, options);
  }

  /**
   * Sends a Telegram gift. The answer means that the order was accepted. Only the status `SENT`
   * means sent, see `gifts.orders.wait`.
   */
  async send(params: GiftSendParams, options?: RequestOptions): Promise<GiftOrder> {
    const reference = referenceOf(params);
    const body = {
      reference,
      giftId: text('giftId', params.giftId),
      recipientUsername: text('username', params.username),
      maxStars: count('maxStars', params.maxStars),
      showSender: params.showSender,
      message: optional(text, 'message', params.message),
      maxFeeNano: optional(nanoString, 'maxFeeNano', params.maxFeeNano),
    };
    // Here the reference alone keeps a second gift from being sent.
    return this.#http.request(
      { method: 'POST', path: '/gifts/orders', body, order: { reference } },
      options,
    );
  }
}
