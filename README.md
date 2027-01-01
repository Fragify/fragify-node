<div align="center">

<a href="https://fragify.dev/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Fragify/fragify-node/main/assets/fragify-logo-dark.png">
    <img src="https://raw.githubusercontent.com/Fragify/fragify-node/main/assets/fragify-logo.png" alt="Fragify" width="320">
  </picture>
</a>

<h1>Fragify for Node.js and TypeScript</h1>

<p>The official SDK for the Fragify API: Telegram Stars, Premium, gifts, NFT gifts, giveaways, Telegram Ads and TON transfers.</p>

[![npm](https://img.shields.io/npm/v/fragify?color=0FA39E)](https://www.npmjs.com/package/fragify)
[![CI](https://github.com/Fragify/fragify-node/actions/workflows/ci.yml/badge.svg)](https://github.com/Fragify/fragify-node/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/node/v/fragify?color=0FA39E)](https://nodejs.org/)
[![Types](https://img.shields.io/npm/types/fragify?color=0FA39E)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-0FA39E)](https://github.com/Fragify/fragify-node/blob/main/LICENSE)

[Documentation](https://fragify.dev/docs/en/) ·
[Mini App](https://t.me/FragifyApp) ·
[Telegram channel](https://t.me/FragifyApi) ·
[Examples](https://github.com/Fragify/fragify-node/tree/main/examples) ·
[Python SDK](https://github.com/Fragify/fragify-python)

**English** · [فارسی](https://github.com/Fragify/fragify-node/blob/main/README.fa.md)

</div>

[Fragify](https://fragify.dev/) is an independent Fragment API for shops, bots and websites. With this package your server can buy Telegram Stars, Telegram Premium, NFT gifts, giveaways and Telegram Ads funds on Fragment, send Telegram gifts from your own account, and transfer TON.

- **Typed**: every parameter, answer and webhook, for ES modules and CommonJS.
- **No dependencies**: it uses the `fetch` and `crypto` of Node.js.
- **Careful with money**: amounts are exact, every purchase has a price limit, and a request that is sent again never buys twice.
- **Free to try**: a test key gives the same answers with invented data and spends nothing.

> Fragify is an independent service. It is not affiliated with Telegram, Fragment or the TON Foundation. This package is the official SDK of Fragify.

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Authentication](#authentication)
- [What you can do](#what-you-can-do)
- [Amounts](#amounts)
- [Errors](#errors)
- [Idempotency and safe retries](#idempotency-and-safe-retries)
- [Webhooks](#webhooks)
- [Test mode](#test-mode)
- [Settings](#settings)
- [Security](#security)
- [Documentation and support](#documentation-and-support)

## Installation

```bash
npm install fragify
```

It needs Node.js 20.3 or later. Use it on a server only, never in a browser or an app: whoever has the key can spend your balance.

## Quick start

1. Open the [Fragify Mini App](https://t.me/FragifyApp) in Telegram and make a **test key**. It starts with `fgm_test_`.
2. Put it into the environment variable `FRAGIFY_API_KEY`.
3. Buy the first Stars. With a test key they are invented, and nothing is spent.

```ts
import { Fragify, toNano } from 'fragify';

const fragify = new Fragify(); // Reads FRAGIFY_API_KEY.

const order = await fragify.stars.buy({
  username: 'example',
  amount: 100,
  maxTotalNano: toNano('2.5'), // You never pay more than this, in TON.
  reference: 'shop-1001', // The number of the order in your own shop.
});

const result = await fragify.orders.wait(order.id);
console.log(result.status); // COMPLETED
```

With CommonJS, it is `const { Fragify } = require('fragify')`.

## Authentication

The client reads `FRAGIFY_API_KEY`. You can also pass the key:

```ts
import { Fragify } from 'fragify';

const fragify = new Fragify({ apiKey: process.env.MY_FRAGIFY_KEY });
console.log(fragify.isTest); // true with a test key
```

| Key      | Starts with | What it does                                       |
| -------- | ----------- | -------------------------------------------------- |
| Test key | `fgm_test_` | Invented data. Nothing is bought, sent or spent    |
| Real key | `fgm_`      | Real purchases with your balance and your accounts |

You make both in the Mini App. For a real key you first connect your Fragment account there. You can also limit the key to the IP addresses of your servers.

## What you can do

| What                        | Methods                                                         |
| --------------------------- | --------------------------------------------------------------- |
| [Balance](#balance)         | `balance.get`, `gifts.balance`                                  |
| [Products and prices][p]    | `products.list`, and `quote` for everything that Fragment sells |
| [Telegram Stars][stars]     | `stars.check`, `stars.quote`, `stars.buy`                       |
| [Telegram Premium][premium] | `premium.check`, `premium.quote`, `premium.buy`                 |
| [Telegram gifts][gifts]     | `gifts.list`, `gifts.send`, `gifts.orders.*`                    |
| [NFT gifts](#nft-gifts)     | `nftGifts.check`, `nftGifts.quote`, `nftGifts.buy`              |
| [Giveaways](#giveaways)     | `giveaways.stars.*`, `giveaways.premium.*`                      |
| [Telegram Ads][ads]         | `ads.check`, `ads.quote`, `ads.topUp`                           |
| [TON transfers][ton]        | `transfers.send`, `.get`, `.find`, `.list`, `.iterate`, `.wait` |
| [Orders and history][o]     | `orders.get`, `.find`, `.list`, `.iterate`, `.wait`             |
| [Webhooks](#webhooks)       | `verifyWebhook`                                                 |

[p]: #products-and-prices
[stars]: #telegram-stars
[premium]: #telegram-premium
[gifts]: #telegram-gifts
[ads]: #telegram-ads
[ton]: #ton-transfers
[o]: #orders-and-history

### Balance

```ts
import { fromNano } from 'fragify';

// Pays for everything from Fragment, for transfers, and for the fee of Telegram gifts.
const balance = await fragify.balance.get();
console.log(fromNano(balance.availableNano), 'TON');

// The Stars of your connected Telegram account. They pay for Telegram gifts.
const { stars, limits } = await fragify.gifts.balance();
console.log(stars, limits.leftTodayStars);
```

### Products and prices

```ts
const { items } = await fragify.products.list();
for (const product of items) {
  if (product.productType === 'STARS') console.log(product.minQuantity, product.maxQuantity);
  if (product.productType === 'PREMIUM') console.log(product.options); // Months and prices
}

// The exact price. A quote reserves nothing and holds for a few minutes.
const quote = await fragify.premium.quote({ username: 'example', months: 3 });
console.log(quote.totalNano, quote.expiresAt);
```

Every purchase needs a limit for its price: either `maxTotalNano`, the most you want to pay, or `quoteId`, the price of a quote. When the price is higher, the purchase is refused and nothing is paid.

### Telegram Stars

```ts
import { toNano } from 'fragify';

// Optional: show the name, so that your customer can make sure it is the right person.
const recipient = await fragify.stars.check('example');
if (recipient.result === 'INVALID') throw new Error('There is no such user');
console.log(recipient.displayName);

const order = await fragify.stars.buy({
  username: 'example',
  amount: 100,
  maxTotalNano: toNano('2.5'),
  reference: 'shop-1002',
});
```

### Telegram Premium

```ts
const quote = await fragify.premium.quote({ username: 'example', months: 3 });
const order = await fragify.premium.buy({
  username: 'example',
  months: 3, // 3, 6 or 12
  quoteId: quote.id,
  reference: 'shop-1003',
});
```

### Telegram gifts

Gifts are sent from your own Telegram account, which you connect in the Mini App. Its Stars pay for them, and a small fee comes from your TON balance.

```ts
const { items } = await fragify.gifts.list();
const gift = items.find((item) => item.available);
if (!gift) throw new Error('No gift is on sale');

const sent = await fragify.gifts.send({
  giftId: gift.id,
  username: 'example',
  maxStars: gift.stars,
  message: 'Happy birthday!',
  reference: 'gift-1001',
});
const result = await fragify.gifts.orders.wait(sent.id);
console.log(result.status); // SENT
```

### NFT gifts

```ts
const link = 'https://fragment.com/gift/icecream-106934';

const gift = await fragify.nftGifts.check(link);
console.log(gift.displayName, gift.forSale, gift.attributes);

const quote = await fragify.nftGifts.quote({ gift: link });
const order = await fragify.nftGifts.buy({
  gift: link,
  quoteId: quote.id,
  reference: 'nft-1001',
});
```

Add `recipientWallet` to pass the gift on to the TON wallet of your customer. You first turn on automatic forwarding in the bot.

### Giveaways

```ts
const stars = { channel: 'your_channel', amount: 500, winners: 5 };
const quote = await fragify.giveaways.stars.quote(stars);
const order = await fragify.giveaways.stars.buy({
  ...stars,
  quoteId: quote.id,
  reference: 'giveaway-1001',
});

// Or Premium for the winners:
const premium = { channel: 'your_channel', months: 3, winners: 10 } as const;
console.log((await fragify.giveaways.premium.quote(premium)).totalNano);
```

A giveaway is prepaid. Once its order is `COMPLETED`, an admin of the channel starts it in Telegram, under the boosts of the channel. Telegram picks the winners.

### Telegram Ads

```ts
import { toNano } from 'fragify';

// Copy this link from the part of Telegram Ads where you add funds.
const account = 'https://fragment.com/ads/pay?account=YOUR_ADS_CODE_HERE';
console.log((await fragify.ads.check(account)).displayName);

const order = await fragify.ads.topUp({
  account,
  amountNano: toNano('5'), // All of it reaches the account.
  maxTotalNano: toNano('5.05'), // The network fee comes on top.
  reference: 'ads-1001',
});
```

### TON transfers

```ts
import { toNano } from 'fragify';

const transfer = await fragify.transfers.send({
  recipientWallet: process.env.RECIPIENT_WALLET!,
  amountNano: toNano('1.5'),
  comment: 'Invoice 1001', // Everybody can read it on the blockchain.
  reference: 'transfer-1001',
});
const result = await fragify.transfers.wait(transfer.id);
console.log(result.status); // SENT
```

With a real key, you first turn transfers on in the Mini App and set their limits and allowed IP addresses. A transfer cannot be undone.

### Orders and history

```ts
// By your own reference. null: it was never accepted.
const order = await fragify.orders.find('shop-1001');

// One page, newest first.
const { items, nextCursor } = await fragify.orders.list({ status: 'COMPLETED', limit: 50 });

// Everything since a date. More pages are read as you get to them.
for await (const order of fragify.orders.iterate({ createdFrom: new Date('2027-01-01') }))
  console.log(order.reference, order.productType, order.status, order.totalNano);
```

`gifts.orders` and `transfers` have the same methods. Each of the three has its own list.

| Status                               | What it means                                                                      |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| `COMPLETED`, `SENT`                  | Delivered. No other status means that                                              |
| `FAILED`, `EXPIRED`, `CANCELLED`     | It will not be delivered. For an order, `settlement` says what became of the money |
| `MANUAL_REVIEW`, `REVIEW`, `UNKNOWN` | The result is not known yet and is being checked. **Do not buy or send it again**  |
| Everything else                      | On its way                                                                         |

## Amounts

Names that end in `Nano` are whole nanotons, so nothing is ever rounded: 1 TON is 1,000,000,000 nanotons.

```ts
import { fromNano, toNano } from 'fragify';

toNano('2.5'); // 2500000000n
fromNano('2500000000'); // '2.5'
```

Answers have them as strings. Use `BigInt(order.totalNano)` to calculate, and never `Number` or `parseFloat`.

## Errors

```ts
import { APIConnectionError, APIError, toNano } from 'fragify';

try {
  await fragify.stars.buy({
    username: 'example',
    amount: 100,
    maxTotalNano: toNano('2.5'),
    reference: 'shop-1004',
  });
} catch (error) {
  if (error instanceof APIError && !error.outcomeUnknown) {
    // A clear no: nothing was bought.
    console.log(error.code, error.message, error.requestId); // Such as PRICE_CHANGED
  } else if (error instanceof APIError || error instanceof APIConnectionError) {
    // No clear answer arrived. Look it up before you do anything else.
    const order = await fragify.orders.find('shop-1004');
    console.log(order ? 'It was bought' : 'It was not bought');
  } else throw error;
}
```

| Class                       | When                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| `InvalidArgumentError`      | An argument cannot be right. Nothing was sent                                            |
| `BadRequestError`           | 400, `INVALID_REQUEST`. The message names the field                                      |
| `AuthenticationError`       | 401, `UNAUTHENTICATED`                                                                   |
| `PermissionDeniedError`     | 403, such as `IP_NOT_ALLOWED`, `CONNECTION_REQUIRED`, `TRANSFERS_OFF`                    |
| `NotFoundError`             | 404, `NOT_FOUND`                                                                         |
| `ConflictError`             | 409, such as `PRICE_CHANGED`, `QUOTE_EXPIRED`, `REFERENCE_REUSED`, `LIMIT_EXCEEDED`      |
| `UnprocessableRequestError` | 422, such as `INVALID_RECIPIENT`, `PRODUCT_UNAVAILABLE`, `INSUFFICIENT_FUNDS`            |
| `RateLimitError`            | 429, `RATE_LIMITED`. `retryAfter` has the seconds to wait                                |
| `ServerError`               | 500 and above                                                                            |
| `APIConnectionError`        | No answer. `APITimeoutError`: not in time. `RequestAbortedError`: your `signal` ended it |
| `InvalidResponseError`      | The answer cannot be read                                                                |
| `WaitTimeoutError`          | `wait` gave up. The order itself goes on                                                 |
| `WebhookVerificationError`  | A webhook is not genuine                                                                 |

Everything in the table is a `FragifyError`. Those from 400 to 500 are also an `APIError` with `status`, `code`, `retryable`, `requestId` and `retryAfter`.

## Idempotency and safe retries

A lost answer must not become a second purchase, so each purchase, gift and transfer has a `reference`: your own name for it, which works once.

- **Use the number of the order in your own shop** and store it before you send the request. If your program stops in between, send the same request again with the same `reference`: you get the order that exists, and nothing is bought twice.
- Without one, the package makes one up. You find it as `reference` in the answer and in an error, but after a crash it is gone.
- The package repeats a request by itself up to two times when the connection fails or the server is busy. It always sends the same bytes with the same key, so this is safe for purchases, too.
- It does not repeat what was refused, such as a changed price.
- When `error.outcomeUnknown` is `true`, nobody knows whether the request was accepted. Look it up with `find(reference)`, or send the same request again. **Never send it with a new reference.**

`idempotencyKey` is the same as `reference` unless you set it.

## Webhooks

Set the address of your webhook in the Mini App and put the signing secret, which you see once, into `FRAGIFY_WEBHOOK_SECRET`. `verifyWebhook` makes sure that a request is from Fragify and not older than five minutes.

```ts
import express from 'express';
import { WebhookVerificationError, verifyWebhook } from 'fragify';

const app = express();

// The signature is made from the bytes as they arrived, so this route needs them unparsed.
app.post('/webhooks/fragify', express.raw({ type: '*/*' }), (request, response) => {
  let event;
  try {
    event = verifyWebhook(request.body, request.headers);
  } catch (error) {
    if (!(error instanceof WebhookVerificationError)) throw error;
    response.sendStatus(400);
    return;
  }
  response.sendStatus(204); // Answer at once, and do slow work later.

  if (event.type === 'order.changed') console.log(event.reference, event.status, event.version);
  if (event.type === 'transfer.changed') console.log(event.reference, event.status);
});
```

- Without a 2xx answer, an event comes again for 24 hours.
- Events can arrive twice or out of order. Keep the `version` of each order and ignore events that are not newer.
- Events from a test key have `test: true`.
- Telegram gifts have no webhook. Use `gifts.orders.wait` or `gifts.orders.get`.

[`examples/webhook-server.mjs`](https://github.com/Fragify/fragify-node/blob/main/examples/webhook-server.mjs) does the same without a framework.

## Test mode

With a test key, every method works as usual with invented data. You need no balance and no connected account. Orders are finished after about five seconds and have `test: true`.

| To see                      | Use                                                                   |
| --------------------------- | --------------------------------------------------------------------- |
| An order that succeeds      | Any name, such as `example`                                           |
| An order that fails         | A name with `fail` in it. For a transfer, a comment with `fail` in it |
| A recipient that is refused | A name with `notfound` in it: `INVALID_RECIPIENT`                     |

To go live, replace the key. The code stays the same. Every program in [`examples`](https://github.com/Fragify/fragify-node/tree/main/examples) runs with a test key only.

## Settings

```ts
import { Fragify } from 'fragify';

const fragify = new Fragify({
  timeout: 30_000, // Milliseconds to wait for each answer
  maxRetries: 2, // 0 turns repeating off
});

// For one call only:
await fragify.balance.get({ timeout: 5_000, maxRetries: 0, signal: AbortSignal.timeout(8_000) });
```

| Option       | Environment variable     | Default                      |
| ------------ | ------------------------ | ---------------------------- |
| `apiKey`     | `FRAGIFY_API_KEY`        |                              |
| `baseURL`    | `FRAGIFY_BASE_URL`       | `https://fragify.dev/api/v1` |
| `timeout`    |                          | `30000`                      |
| `maxRetries` |                          | `2`                          |
| `fetch`      |                          | The `fetch` of Node.js       |
|              | `FRAGIFY_WEBHOOK_SECRET` | The secret for webhooks      |

## Security

- Keep the key and the signing secret in environment variables or a secret store, never in your code or in Git.
- Call the API from your server only. A key in a website, an app or a bot's public code can be used by anybody.
- Allow only the IP addresses of your servers, and set limits. Both are in the Mini App.
- Verify every webhook, and read the order again before you deliver something expensive.
- If a key gets out, replace it in the Mini App at once.

Found a weakness in this package? Please report it in private, as described in [SECURITY.md](https://github.com/Fragify/fragify-node/blob/main/SECURITY.md).

## Documentation and support

- [API documentation](https://fragify.dev/docs/en/) with every field, status and error
- [Telegram Stars API](https://fragify.dev/en/telegram-stars-api/), [Premium API](https://fragify.dev/en/telegram-premium-api/), [Gifts API](https://fragify.dev/en/telegram-gifts-api/), [NFT Gifts API](https://fragify.dev/en/telegram-nft-gifts-api/) and [Ads API](https://fragify.dev/en/telegram-ads-api/) in detail
- [Issues](https://github.com/Fragify/fragify-node/issues) for this package
- [@FragifyApp](https://t.me/FragifyApp) for your account, orders and payments, and [@FragifyApi](https://t.me/FragifyApi) for news

Contributions are welcome, see [CONTRIBUTING.md](https://github.com/Fragify/fragify-node/blob/main/CONTRIBUTING.md). Changes are listed in the [changelog](https://github.com/Fragify/fragify-node/blob/main/CHANGELOG.md), and versions follow [Semantic Versioning](https://semver.org/).

## License

[MIT](https://github.com/Fragify/fragify-node/blob/main/LICENSE)
