/**
 * What the API answers, field by field as in the documentation at https://fragify.dev/docs/en/.
 *
 * Fields that end in `Nano` are whole nanotons as a string of digits: 1 TON is "1000000000". Use
 * `BigInt(value)` to calculate and `fromNano(value)` to show them. Times are UTC, ISO 8601.
 */

// ------------------------------------------------------------------ balance

/** `SIMULATED`: nothing here has value. */
export type Network = 'SIMULATED' | 'TESTNET' | 'MAINNET';

export interface Balance {
  network: Network;
  /** The coin of the TON network, now called GRAM. */
  currency: 'TON';
  /** What you can spend. */
  availableNano: string;
  /** Held for what is not finished. Not part of `availableNano`. */
  purchaseHeldNano: string;
  /** Fees that are still on their way. Not part of `availableNano`. */
  feeReservedNano: string;
  asOf: string;
}

// ------------------------------------------------------------------ products

export type ProductType =
  'STARS' | 'PREMIUM' | 'ADS' | 'NFT_GIFT' | 'STARS_GIVEAWAY' | 'PREMIUM_GIVEAWAY';

export interface PremiumOption {
  months: number;
  /** About what it costs. A quote has the exact price. */
  priceNano: string;
}
export interface StarsProduct {
  productType: 'STARS';
  /** `false`: not on sale at the moment. */
  available: boolean;
  minQuantity: number;
  maxQuantity: number;
  step: number;
  /** Only these amounts are on sale. `null`: every amount in the range is. */
  quantities: number[] | null;
}
export interface PremiumProduct {
  productType: 'PREMIUM';
  available: boolean;
  options: PremiumOption[];
}
export interface AdsProduct {
  productType: 'ADS';
  available: boolean;
  minAmountNano: string;
  maxAmountNano: string;
  stepNano: string;
  /** Only these amounts are on sale. `null`: every amount in the range is. */
  amountsNano: string[] | null;
}
export interface NftGiftProduct {
  productType: 'NFT_GIFT';
  /** Each gift has its own price. */
  available: boolean;
  /** `true`: a purchase may name a `recipientWallet`. */
  forwarding: boolean;
}
export interface StarsGiveawayProduct {
  productType: 'STARS_GIVEAWAY';
  available: boolean;
  /** The winners share the Stars of one package. */
  packages: { quantity: number; priceNano: string }[];
}
export interface PremiumGiveawayProduct {
  productType: 'PREMIUM_GIVEAWAY';
  available: boolean;
  /** The prices are for one winner. */
  options: PremiumOption[];
  /** `null`: not known right now. */
  maxWinners: number | null;
}
export type Product =
  | StarsProduct
  | PremiumProduct
  | AdsProduct
  | NftGiftProduct
  | StarsGiveawayProduct
  | PremiumGiveawayProduct;
export interface ProductList {
  items: Product[];
  refreshedAt: string;
}

// ------------------------------------------------------------------ checks

interface Found {
  /** `UNVERIFIED`: nobody could tell right now. The purchase checks again. */
  result: 'VALID' | 'INVALID' | 'UNVERIFIED';
  /** The name that Fragment shows. `null`: not known. */
  displayName: string | null;
}
interface GiftNames {
  /** Such as `icecream-106934`. */
  gift: string;
  giftUrl: string;
  imageUrl: string;
}
export interface RecipientCheck<T extends 'STARS' | 'PREMIUM' = 'STARS' | 'PREMIUM'> extends Found {
  productType: T;
  /** Lowercase and without `@`. */
  recipientUsername: string;
}
export interface AdsAccountCheck extends Found {
  productType: 'ADS';
  adsAccount: string;
}
export interface NftGiftCheck extends GiftNames, Found {
  productType: 'NFT_GIFT';
  /** Only gifts with a fixed price can be bought, not auctions. `null`: not known. */
  forSale: boolean | null;
  /** The price on Fragment, without the network fee. */
  priceNano: string | null;
  attributes: { name: string; value: string; rarity: string | null }[];
}
export interface ChannelCheck<
  T extends 'STARS_GIVEAWAY' | 'PREMIUM_GIVEAWAY' = 'STARS_GIVEAWAY' | 'PREMIUM_GIVEAWAY',
> extends Found {
  productType: T;
  channelUsername: string;
}

// ------------------------------------------------------------------ goods

interface StarsGoods {
  productType: 'STARS';
  /** Number of Stars. */
  quantity: number;
  recipientUsername: string;
}
interface PremiumGoods {
  productType: 'PREMIUM';
  months: number;
  recipientUsername: string;
}
interface AdsGoods {
  productType: 'ADS';
  adsAccount: string;
  /** What the ads account gets. */
  amountNano: string;
}
interface NftGiftGoods extends GiftNames {
  productType: 'NFT_GIFT';
}
interface StarsGiveawayGoods {
  productType: 'STARS_GIVEAWAY';
  channelUsername: string;
  /** All Stars of the giveaway together. */
  quantity: number;
  winners: number;
}
interface PremiumGiveawayGoods {
  productType: 'PREMIUM_GIVEAWAY';
  channelUsername: string;
  months: number;
  winners: number;
}

// ------------------------------------------------------------------ quotes

interface Quoted {
  /** Send this as `quoteId` when you buy. */
  id: string;
  provider: string;
  /** The most it can cost, `networkFeeNano` included. */
  totalNano: string;
  /** The most the network can take. Only the real fee is charged. */
  networkFeeNano: string;
  /** The price holds until then. */
  expiresAt: string;
}
export interface StarsQuote extends StarsGoods, Quoted {}
export interface PremiumQuote extends PremiumGoods, Quoted {}
export interface AdsQuote extends AdsGoods, Quoted {}
export interface NftGiftQuote extends NftGiftGoods, Quoted {}
export interface StarsGiveawayQuote extends StarsGiveawayGoods, Quoted {}
export interface PremiumGiveawayQuote extends PremiumGiveawayGoods, Quoted {}
export type Quote =
  StarsQuote | PremiumQuote | AdsQuote | NftGiftQuote | StarsGiveawayQuote | PremiumGiveawayQuote;

// ------------------------------------------------------------------ orders

/** Only `COMPLETED` means delivered. */
export type OrderStatus =
  | 'CREATED'
  | 'VALIDATING'
  | 'QUOTED'
  | 'AWAITING_APPROVAL'
  | 'QUEUED'
  | 'PREPARING'
  | 'AWAITING_SIGNATURE'
  | 'SUBMITTED'
  | 'CONFIRMING'
  | 'ONCHAIN_CONFIRMED'
  | 'FULFILLMENT_PENDING'
  | 'COMPLETED'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'MANUAL_REVIEW';
/** `HELD`: reserved. `CAPTURED`: spent. `RELEASED`: back in your balance. */
export type Settlement = 'HELD' | 'CAPTURED' | 'RELEASED';
/** Only `SENT` means that the wallet has the gift. */
export type ForwardStatus = 'WAITING' | 'SENDING' | 'SENT' | 'FAILED' | 'CANCELLED';

interface Ordered {
  id: string;
  /** Only with a test key: nothing was bought. */
  test?: true;
  /** Your own name for the purchase. */
  reference: string;
  /** The most it can cost, and once `CAPTURED` what it did cost. */
  totalNano: string;
  status: OrderStatus;
  /** Grows with every change. Ignore older ones. */
  version: number;
  settlement: Settlement;
  /** Why it was not delivered. `null`: no failure. */
  failureCode: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}
export interface StarsOrder extends StarsGoods, Ordered {
  showSender: boolean;
}
export interface PremiumOrder extends PremiumGoods, Ordered {
  showSender: boolean;
}
export interface AdsOrder extends AdsGoods, Ordered {
  /** The name of the ads account, once it was checked. */
  adsAccountName: string | null;
}
export interface NftGiftOrder extends NftGiftGoods, Ordered {
  /** Its title on Fragment, once it was checked. */
  giftTitle: string | null;
  /** The way to `recipientWallet`. `null`: the purchase named none. */
  forwarding: {
    recipientWallet: string;
    status: ForwardStatus;
    transactionUrl: string | null;
  } | null;
}
export interface StarsGiveawayOrder extends StarsGiveawayGoods, Ordered {
  channelName: string | null;
}
export interface PremiumGiveawayOrder extends PremiumGiveawayGoods, Ordered {
  channelName: string | null;
}
/** Look at `productType` to know which one it is. */
export type Order =
  StarsOrder | PremiumOrder | AdsOrder | NftGiftOrder | StarsGiveawayOrder | PremiumGiveawayOrder;

// ------------------------------------------------------------------ Telegram gifts

export interface GiftLimits {
  /** 999999999: no limit. */
  perGiftStars: number;
  /** 999999999: no limit. */
  dailyStars: number;
  /** A new day begins at 00:00 UTC. */
  leftTodayStars: number;
}
/** The Telegram account that sends the gifts. */
export interface GiftAccount {
  name: string;
  /** Without `@`. `null`: it has none. */
  username: string | null;
}
export interface GiftBalance {
  /** Stars on the connected Telegram account. */
  stars: number;
  account: GiftAccount;
  limits: GiftLimits;
  asOf: string;
}
export interface Gift {
  /** Send this as `giftId`. It is text, because it does not fit into a number. */
  id: string;
  emoji: string;
  /** Price in Stars. */
  stars: number;
  available: boolean;
  /** Always `null`: limited gifts are not offered. */
  remaining: number | null;
  /** `OCCASION`: made for a day of the year. */
  kind: 'STANDARD' | 'OCCASION';
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  /** Such as `VALENTINE`. `null`: not known, or no such gift. */
  occasion: string | null;
  /** Service fee, from your TON balance. `null`: not known right now. */
  feeNano: string | null;
}
export interface GiftList {
  account: GiftAccount & { stars: number };
  limits: GiftLimits;
  items: Gift[];
}
/** Only `SENT` means sent. With `UNKNOWN` and `REVIEW`, do not order the gift again. */
export type GiftOrderStatus = 'PENDING' | 'SENDING' | 'UNKNOWN' | 'REVIEW' | 'SENT' | 'FAILED';
export type GiftFailure =
  | 'NOT_CONNECTED'
  | 'STARS_LOW'
  | 'SOLD_OUT'
  | 'PRICE_CHANGED'
  | 'INVALID_RECIPIENT'
  | 'LIMIT_EXCEEDED'
  | 'TIMED_OUT'
  | 'MESSAGE_REFUSED'
  | 'REFUSED';
export interface GiftOrder {
  id: string;
  /** Only with a test key: nothing was sent. */
  test?: true;
  reference: string;
  giftId: string;
  giftEmoji: string;
  recipientUsername: string;
  recipientName: string | null;
  showSender: boolean;
  message: string | null;
  maxStars: number;
  /** The price, and once `SENT` what was paid. */
  stars: number;
  /** Service fee, held until the gift is `SENT`. "0" with `FAILED`: you got it back. */
  feeNano: string;
  status: GiftOrderStatus;
  /** Grows with every change. Ignore older ones. */
  version: number;
  /** With `FAILED`. No Stars were paid. */
  failureCode: GiftFailure | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

// ------------------------------------------------------------------ transfers

/** Only `SENT` means sent. With `REVIEW` nobody can tell yet, so do not send the money again. */
export type TransferStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED' | 'REVIEW';
export interface Transfer {
  id: string;
  /** Only with a test key: nothing was sent. */
  test?: true;
  reference: string;
  recipientWallet: string;
  /** What the wallet gets. */
  amountNano: string;
  comment: string | null;
  status: TransferStatus;
  /** Grows with every change. Ignore older ones. */
  version: number;
  /** Held on top of the amount. What the network does not take comes back. */
  maxNetworkFeeNano: string;
  /** What the network did take. `null`: not known yet. */
  networkFeeNano: string | null;
  /** Hex. */
  transactionHash: string | null;
  transactionUrl: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

// ------------------------------------------------------------------ lists

/** One page, newest first. */
export interface Page<T> {
  items: T[];
  /** Send it as `cursor` for the next page. `null`: this was the last one. */
  nextCursor: string | null;
}

// ------------------------------------------------------------------ webhooks

interface EventBase {
  /** The same event can arrive twice. It then has the same id. */
  eventId: string;
  occurredAt: string;
}
export interface OrderChangedEvent extends EventBase {
  type: 'order.changed';
  orderId: string;
  reference: string;
  version: number;
  status: OrderStatus;
  /** Only for a purchase that named a `recipientWallet`. */
  forwarding?: ForwardStatus;
  /** Only for an order of a test key. */
  test?: true;
}
export interface TransferChangedEvent extends EventBase {
  type: 'transfer.changed';
  transferId: string;
  reference: string;
  version: number;
  status: TransferStatus;
  transactionHash: string | null;
  /** Only for a transfer of a test key. */
  test?: true;
}
/** Sent when you try your address in the Mini App. It belongs to no order. */
export interface WebhookTestEvent extends EventBase {
  type: 'webhook.test';
  test: true;
}
/** New types may come. Answer those you do not know with 2xx and ignore them. */
export type WebhookEvent = OrderChangedEvent | TransferChangedEvent | WebhookTestEvent;
