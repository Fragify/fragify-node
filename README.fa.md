<div align="center">

<a href="https://fragify.dev/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Fragify/fragify-node/main/assets/fragify-logo-dark.png">
    <img src="https://raw.githubusercontent.com/Fragify/fragify-node/main/assets/fragify-logo.png" alt="Fragify" width="320">
  </picture>
</a>

<h1 dir="rtl">فرگیفای برای Node.js و TypeScript</h1>

<p dir="rtl">SDK رسمی API فرگیفای: استارز، پریمیوم، گیفت، گیفت NFT، قرعه‌کشی، تبلیغات تلگرام و انتقال TON</p>

[![npm](https://img.shields.io/npm/v/fragify?color=0FA39E)](https://www.npmjs.com/package/fragify)
[![CI](https://github.com/Fragify/fragify-node/actions/workflows/ci.yml/badge.svg)](https://github.com/Fragify/fragify-node/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/node/v/fragify?color=0FA39E)](https://nodejs.org/)
[![Types](https://img.shields.io/npm/types/fragify?color=0FA39E)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-0FA39E)](https://github.com/Fragify/fragify-node/blob/main/LICENSE)

<div dir="rtl">

[مستندات](https://fragify.dev/docs/) ·
[مینی‌اپ](https://t.me/FragifyApp) ·
[کانال تلگرام](https://t.me/FragifyApi) ·
[نمونه‌ها](https://github.com/Fragify/fragify-node/tree/main/examples) ·
[نسخهٔ پایتون](https://github.com/Fragify/fragify-python)

[English](https://github.com/Fragify/fragify-node/blob/main/README.md) · **فارسی**

</div>

</div>

<div dir="rtl">

[فرگیفای](https://fragify.dev/) یک وب‌سرویس مستقل فرگمنت (Fragment API) برای فروشگاه‌ها، ربات‌ها و سایت‌هاست. با این بسته، سرور شما می‌تواند از فرگمنت استارز تلگرام، پریمیوم تلگرام، گیفت NFT، قرعه‌کشی و شارژ تبلیغات تلگرام بخرد، از حساب خودتان گیفت تلگرام بفرستد و TON منتقل کند.

- **تایپ کامل**: همهٔ ورودی‌ها، جواب‌ها و وب‌هوک‌ها تایپ دارند؛ برای ES modules و CommonJS.
- **بدون وابستگی**: از `fetch` و `crypto` خود Node.js استفاده می‌کند.
- **دقیق در حساب و کتاب**: مبلغ‌ها گرد نمی‌شوند، هر خرید سقف قیمت دارد و درخواستی که دوباره فرستاده شود، دو بار خرید نمی‌کند.
- **آزمایش رایگان**: کلید آزمایشی همان جواب‌ها را با دادهٔ ساختگی می‌دهد و چیزی خرج نمی‌کند.

> فرگیفای سرویسی مستقل است و به تلگرام، فرگمنت یا بنیاد TON وابسته نیست. این بسته SDK رسمی خود فرگیفای است.

## فهرست

- [نصب](#نصب)
- [شروع سریع](#شروع-سریع)
- [کلید API](#کلید-api)
- [امکانات](#امکانات)
- [مبلغ‌ها](#مبلغ‌ها)
- [خطاها](#خطاها)
- [جلوگیری از خرید تکراری](#جلوگیری-از-خرید-تکراری)
- [وب‌هوک](#وب‌هوک)
- [حالت آزمایشی](#حالت-آزمایشی)
- [تنظیمات](#تنظیمات)
- [امنیت](#امنیت)
- [مستندات و پشتیبانی](#مستندات-و-پشتیبانی)

## نصب

</div>

```bash
npm install fragify
```

<div dir="rtl">

به Node.js نسخهٔ 20.3 یا بالاتر نیاز دارد. فقط روی سرور از آن استفاده کنید، نه در مرورگر یا برنامه‌ای که دست دیگران می‌رسد: هر کس کلید را داشته باشد، می‌تواند موجودی شما را خرج کند.

## شروع سریع

1. [مینی‌اپ فرگیفای](https://t.me/FragifyApp) را در تلگرام باز کنید و یک **کلید آزمایشی** بسازید. این کلید با <code dir="ltr">fgm_test_</code> شروع می‌شود.
2. آن را در متغیر محیطی `FRAGIFY_API_KEY` بگذارید.
3. اولین استارز را بخرید. با کلید آزمایشی همه‌چیز ساختگی است و پولی خرج نمی‌شود.

</div>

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

<div dir="rtl">

در این نمونه، `maxTotalNano` بیشترین مبلغی است که حاضرید به TON بپردازید و `reference` شمارهٔ سفارش در فروشگاه خودتان است.

در CommonJS بنویسید: `const { Fragify } = require('fragify')`

## کلید API

کلید از متغیر `FRAGIFY_API_KEY` خوانده می‌شود. می‌توانید آن را مستقیم هم بدهید:

</div>

```ts
import { Fragify } from 'fragify';

const fragify = new Fragify({ apiKey: process.env.MY_FRAGIFY_KEY });
console.log(fragify.isTest); // true with a test key
```

<div dir="rtl">

| کلید         | شروع با                          | کاربرد                                          |
| ------------ | -------------------------------- | ----------------------------------------------- |
| کلید آزمایشی | <code dir="ltr">fgm_test_</code> | دادهٔ ساختگی. چیزی خریده، فرستاده یا خرج نمی‌شود |
| کلید اصلی    | <code dir="ltr">fgm_</code>      | خرید واقعی با موجودی و حساب‌های خودتان          |

هر دو را در مینی‌اپ می‌سازید. برای کلید اصلی، اول حساب فرگمنت خود را همان‌جا وصل می‌کنید. همچنین می‌توانید کلید را به IP سرورهای خودتان محدود کنید.

## امکانات

| بخش                                       | متدها                                                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [موجودی](#موجودی)                         | `balance.get`، `gifts.balance`                                                                                                                                           |
| [محصول‌ها و قیمت](#محصول‌ها-و-قیمت)       | `products.list` و `quote` برای هر چیزی که فرگمنت می‌فروشد                                                                                                                |
| [استارز تلگرام](#استارز-تلگرام)           | `stars.check`، `stars.quote`، `stars.buy`                                                                                                                                |
| [پریمیوم تلگرام](#پریمیوم-تلگرام)         | `premium.check`، `premium.quote`، `premium.buy`                                                                                                                          |
| [گیفت تلگرام](#گیفت-تلگرام)               | `gifts.list`، `gifts.send`، <code dir="ltr">gifts.orders.&#42;</code>                                                                                                    |
| [گیفت NFT](#گیفت-nft)                     | `nftGifts.check`، `nftGifts.quote`، `nftGifts.buy`                                                                                                                       |
| [قرعه‌کشی](#قرعه‌کشی)                     | <code dir="ltr">giveaways.stars.&#42;</code>، <code dir="ltr">giveaways.premium.&#42;</code>                                                                             |
| [تبلیغات تلگرام](#تبلیغات-تلگرام)         | `ads.check`، `ads.quote`، `ads.topUp`                                                                                                                                    |
| [انتقال TON](#انتقال-ton)                 | `transfers.send`، <code dir="ltr">.get</code>، <code dir="ltr">.find</code>، <code dir="ltr">.list</code>، <code dir="ltr">.iterate</code>، <code dir="ltr">.wait</code> |
| [سفارش‌ها و تاریخچه](#سفارش‌ها-و-تاریخچه) | `orders.get`، <code dir="ltr">.find</code>، <code dir="ltr">.list</code>، <code dir="ltr">.iterate</code>، <code dir="ltr">.wait</code>                                  |
| [وب‌هوک](#وب‌هوک)                         | `verifyWebhook`                                                                                                                                                          |

### موجودی

موجودی GRAM (TON) برای همهٔ خریدهای فرگمنت، انتقال‌ها و کارمزد گیفت تلگرام است. استارز حساب تلگرام وصل‌شده فقط برای گیفت تلگرام خرج می‌شود.

</div>

```ts
import { fromNano } from 'fragify';

// Pays for everything from Fragment, for transfers, and for the fee of Telegram gifts.
const balance = await fragify.balance.get();
console.log(fromNano(balance.availableNano), 'TON');

// The Stars of your connected Telegram account. They pay for Telegram gifts.
const { stars, limits } = await fragify.gifts.balance();
console.log(stars, limits.leftTodayStars);
```

<div dir="rtl">

### محصول‌ها و قیمت

</div>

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

<div dir="rtl">

قیمت دقیق را `quote` می‌دهد. چیزی رزرو نمی‌کند و چند دقیقه اعتبار دارد.

هر خرید باید سقف قیمت داشته باشد: یا `maxTotalNano`، یعنی بیشترین مبلغی که می‌پردازید، یا `quoteId`، یعنی قیمتی که از `quote` گرفته‌اید. اگر قیمت بالاتر برود، خرید رد می‌شود و پولی کم نمی‌شود.

### استارز تلگرام

بررسی گیرنده با `check` اختیاری است. نام او را به مشتری نشان دهید تا مطمئن شود درست وارد کرده است.

</div>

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

<div dir="rtl">

### پریمیوم تلگرام

مدت می‌تواند ۳، ۶ یا ۱۲ ماه باشد.

</div>

```ts
const quote = await fragify.premium.quote({ username: 'example', months: 3 });
const order = await fragify.premium.buy({
  username: 'example',
  months: 3, // 3, 6 or 12
  quoteId: quote.id,
  reference: 'shop-1003',
});
```

<div dir="rtl">

### گیفت تلگرام

گیفت از حساب تلگرام خودتان فرستاده می‌شود که در مینی‌اپ وصل می‌کنید. قیمت آن از استارز همان حساب و یک کارمزد کم از موجودی TON شما پرداخت می‌شود.

</div>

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

<div dir="rtl">

### گیفت NFT

</div>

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

<div dir="rtl">

اگر `recipientWallet` را هم بفرستید، گیفت به کیف پول TON مشتری منتقل می‌شود. اول باید ارسال خودکار را در ربات روشن کنید.

### قرعه‌کشی

جایزه می‌تواند استارز یا پریمیوم باشد.

</div>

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

<div dir="rtl">

قرعه‌کشی پیش‌پرداخت است. وقتی سفارش `COMPLETED` شد، یکی از مدیرهای کانال آن را در تلگرام، بخش بوست‌های کانال، شروع می‌کند. برنده‌ها را تلگرام انتخاب می‌کند.

### تبلیغات تلگرام

لینک حساب را از صفحهٔ افزایش موجودی در تبلیغات تلگرام کپی کنید. همهٔ مبلغ به حساب می‌رسد و کارمزد شبکه جداست.

</div>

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

<div dir="rtl">

### انتقال TON

</div>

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

<div dir="rtl">

با کلید اصلی، اول باید انتقال را در مینی‌اپ روشن کنید و سقف و IPهای مجاز آن را مشخص کنید. متن `comment` را همه در بلاک‌چین می‌بینند و انتقال قابل برگشت نیست.

### سفارش‌ها و تاریخچه

با `find` سفارش را با شمارهٔ خودتان پیدا می‌کنید. اگر هرگز ثبت نشده باشد، جواب `null` است. با `list` یک صفحه و با `iterate` همهٔ سفارش‌ها را می‌گیرید؛ تازه‌ترین‌ها اول می‌آیند.

</div>

```ts
// By your own reference. null: it was never accepted.
const order = await fragify.orders.find('shop-1001');

// One page, newest first.
const { items, nextCursor } = await fragify.orders.list({ status: 'COMPLETED', limit: 50 });

// Everything since a date. More pages are read as you get to them.
for await (const order of fragify.orders.iterate({ createdFrom: new Date('2027-01-01') }))
  console.log(order.reference, order.productType, order.status, order.totalNano);
```

<div dir="rtl">

`gifts.orders` و `transfers` هم همین متدها را دارند. هر کدام از این سه، فهرست جداگانهٔ خود را دارد.

| وضعیت                                | معنی                                                                 |
| ------------------------------------ | -------------------------------------------------------------------- |
| `COMPLETED`، `SENT`                  | تحویل شد. هیچ وضعیت دیگری این معنی را ندارد                          |
| `FAILED`، `EXPIRED`، `CANCELLED`     | تحویل نمی‌شود. در سفارش‌ها، `settlement` می‌گوید پول چه شد           |
| `MANUAL_REVIEW`، `REVIEW`، `UNKNOWN` | نتیجه هنوز معلوم نیست و در حال بررسی است. **دوباره نخرید و نفرستید** |
| بقیه                                 | در حال انجام                                                         |

## مبلغ‌ها

نام‌هایی که به <code dir="ltr">Nano</code> ختم می‌شوند، نانوتون کامل هستند تا چیزی گرد نشود: هر ۱ TON برابر ۱٬۰۰۰٬۰۰۰٬۰۰۰ نانوتون است.

</div>

```ts
import { fromNano, toNano } from 'fragify';

toNano('2.5'); // 2500000000n
fromNano('2500000000'); // '2.5'
```

<div dir="rtl">

این مقدارها در جواب‌ها رشته هستند. برای محاسبه از `BigInt(order.totalNano)` استفاده کنید، نه `Number` یا `parseFloat`.

## خطاها

</div>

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

<div dir="rtl">

اگر `outcomeUnknown` برابر `false` باشد، جواب روشن است: چیزی خریده نشده است. در غیر این صورت، قبل از هر کار دیگری سفارش را با `find` پیدا کنید.

| کلاس                        | چه وقت                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `InvalidArgumentError`      | یکی از ورودی‌ها نمی‌تواند درست باشد. چیزی فرستاده نشد                                                          |
| `BadRequestError`           | 400، کد `INVALID_REQUEST`. نام فیلد در پیام آمده است                                                           |
| `AuthenticationError`       | 401، کد `UNAUTHENTICATED`                                                                                      |
| `PermissionDeniedError`     | 403، مثل `IP_NOT_ALLOWED`، `CONNECTION_REQUIRED`، `TRANSFERS_OFF`                                              |
| `NotFoundError`             | 404، کد `NOT_FOUND`                                                                                            |
| `ConflictError`             | 409، مثل `PRICE_CHANGED`، `QUOTE_EXPIRED`، `REFERENCE_REUSED`، `LIMIT_EXCEEDED`                                |
| `UnprocessableRequestError` | 422، مثل `INVALID_RECIPIENT`، `PRODUCT_UNAVAILABLE`، `INSUFFICIENT_FUNDS`                                      |
| `RateLimitError`            | 429، کد `RATE_LIMITED`. ثانیه‌های انتظار در `retryAfter` است                                                   |
| `ServerError`               | 500 به بالا                                                                                                    |
| `APIConnectionError`        | جوابی نرسید. `APITimeoutError` یعنی به‌موقع نرسید و `RequestAbortedError` یعنی `signal` خودتان آن را متوقف کرد |
| `InvalidResponseError`      | جواب قابل خواندن نیست                                                                                          |
| `WaitTimeoutError`          | مهلت `wait` تمام شد. خود سفارش ادامه دارد                                                                      |
| `WebhookVerificationError`  | وب‌هوک معتبر نیست                                                                                              |

همهٔ این‌ها از نوع `FragifyError` هستند. خطاهای 400 تا 500 از نوع `APIError` هم هستند و `status`، `code`، `retryable`، `requestId` و `retryAfter` دارند.

## جلوگیری از خرید تکراری

جوابی که در راه گم می‌شود، نباید باعث خرید دوم شود. برای همین هر خرید، گیفت و انتقال یک `reference` دارد: نامی که خودتان به آن می‌دهید و فقط یک بار کار می‌کند.

- **شمارهٔ سفارش فروشگاه خودتان را بدهید** و قبل از فرستادن درخواست آن را ذخیره کنید. اگر برنامه وسط کار قطع شد، همان درخواست را با همان `reference` دوباره بفرستید. همان سفارش قبلی را می‌گیرید و چیزی دو بار خریده نمی‌شود.
- اگر آن را ندهید، بسته خودش یکی می‌سازد. آن را در جواب و در خطا به نام `reference` می‌بینید، اما اگر برنامه ناگهان بسته شود، از دست می‌رود.
- وقتی اتصال قطع شود یا سرور شلوغ باشد، بسته خودش درخواست را تا دو بار دیگر می‌فرستد. هر بار دقیقاً همان داده با همان کلید فرستاده می‌شود، پس برای خرید هم امن است.
- درخواستی که رد شده، مثلاً به خاطر تغییر قیمت، تکرار نمی‌شود.
- اگر `error.outcomeUnknown` برابر `true` بود، معلوم نیست درخواست ثبت شده یا نه. با `find(reference)` آن را پیدا کنید یا همان درخواست را دوباره بفرستید. **هرگز آن را با `reference` تازه نفرستید.**

مقدار `idempotencyKey` همان `reference` است، مگر این که خودتان آن را مشخص کنید.

## وب‌هوک

آدرس وب‌هوک را در مینی‌اپ ثبت کنید و رمز امضا را که فقط یک بار نشان داده می‌شود، در `FRAGIFY_WEBHOOK_SECRET` بگذارید. `verifyWebhook` مطمئن می‌شود که درخواست از فرگیفای است و بیشتر از پنج دقیقه از آن نگذشته است.

</div>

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

<div dir="rtl">

- امضا از روی همان بایت‌هایی ساخته شده که رسیده‌اند. پس بدنهٔ درخواست را قبل از بررسی تبدیل نکنید.
- تا وقتی جواب 2xx نگیرد، رویداد تا ۲۴ ساعت دوباره فرستاده می‌شود. زود جواب بدهید و کارهای طولانی را بعد انجام دهید.
- ممکن است یک رویداد دو بار یا جابه‌جا برسد. `version` هر سفارش را نگه دارید و رویدادی را که تازه‌تر نیست، کنار بگذارید.
- رویدادهای کلید آزمایشی `test: true` دارند.
- گیفت تلگرام وب‌هوک ندارد. از `gifts.orders.wait` یا `gifts.orders.get` استفاده کنید.

نمونهٔ بدون فریم‌ورک در [`examples/webhook-server.mjs`](https://github.com/Fragify/fragify-node/blob/main/examples/webhook-server.mjs) است.

## حالت آزمایشی

با کلید آزمایشی همهٔ متدها مثل همیشه کار می‌کنند، اما با دادهٔ ساختگی. به موجودی یا حساب وصل‌شده نیاز ندارید. سفارش‌ها بعد از حدود پنج ثانیه تمام می‌شوند و `test: true` دارند.

| برای دیدن              | این را بفرستید                                             |
| ---------------------- | ---------------------------------------------------------- |
| سفارش موفق             | هر نامی، مثل `example`                                     |
| سفارش ناموفق           | نامی که `fail` دارد. برای انتقال، `comment` که `fail` دارد |
| گیرنده‌ای که رد می‌شود | نامی که `notfound` دارد: `INVALID_RECIPIENT`               |

برای شروع کار واقعی فقط کلید را عوض کنید. کد همان می‌ماند. همهٔ برنامه‌های [`examples`](https://github.com/Fragify/fragify-node/tree/main/examples) فقط با کلید آزمایشی اجرا می‌شوند.

## تنظیمات

</div>

```ts
import { Fragify } from 'fragify';

const fragify = new Fragify({
  timeout: 30_000, // Milliseconds to wait for each answer
  maxRetries: 2, // 0 turns repeating off
});

// For one call only:
await fragify.balance.get({ timeout: 5_000, maxRetries: 0, signal: AbortSignal.timeout(8_000) });
```

<div dir="rtl">

| گزینه        | متغیر محیطی              | پیش‌فرض                      |
| ------------ | ------------------------ | ---------------------------- |
| `apiKey`     | `FRAGIFY_API_KEY`        |                              |
| `baseURL`    | `FRAGIFY_BASE_URL`       | `https://fragify.dev/api/v1` |
| `timeout`    |                          | `30000` میلی‌ثانیه           |
| `maxRetries` |                          | `2`                          |
| `fetch`      |                          | `fetch` خود Node.js          |
|              | `FRAGIFY_WEBHOOK_SECRET` | رمز امضای وب‌هوک             |

## امنیت

- کلید و رمز امضا را در متغیر محیطی یا محل امن نگه دارید، نه در کد و نه در Git.
- API را فقط از سرور خودتان صدا بزنید. کلیدی که در سایت، برنامه یا کد عمومی ربات باشد، برای همه قابل استفاده است.
- فقط IP سرورهای خودتان را مجاز کنید و سقف بگذارید. هر دو در مینی‌اپ هستند.
- امضای هر وب‌هوک را بررسی کنید و قبل از تحویل چیزهای گران، سفارش را دوباره بخوانید.
- اگر کلید لو رفت، فوراً آن را در مینی‌اپ عوض کنید.

اگر ضعفی در این بسته پیدا کردید، لطفاً آن را طبق [SECURITY.md](https://github.com/Fragify/fragify-node/blob/main/SECURITY.md) خصوصی گزارش دهید.

## مستندات و پشتیبانی

- [مستندات API](https://fragify.dev/docs/) با همهٔ فیلدها، وضعیت‌ها و خطاها
- توضیح کامل [API استارز تلگرام](https://fragify.dev/telegram-stars-api/)، [API پریمیوم تلگرام](https://fragify.dev/telegram-premium-api/)، [API گیفت تلگرام](https://fragify.dev/telegram-gifts-api/)، [API گیفت NFT](https://fragify.dev/telegram-nft-gifts-api/) و [API تبلیغات تلگرام](https://fragify.dev/telegram-ads-api/)
- [Issues](https://github.com/Fragify/fragify-node/issues) برای سؤال و مشکل همین بسته
- [@FragifyApp](https://t.me/FragifyApp) برای حساب، سفارش و پرداخت، و [@FragifyApi](https://t.me/FragifyApi) برای خبرها

از مشارکت شما خوشحال می‌شویم: [CONTRIBUTING.md](https://github.com/Fragify/fragify-node/blob/main/CONTRIBUTING.md). تغییرها در [CHANGELOG](https://github.com/Fragify/fragify-node/blob/main/CHANGELOG.md) آمده‌اند و شمارهٔ نسخه‌ها از [Semantic Versioning](https://semver.org/) پیروی می‌کند.

## مجوز

[MIT](https://github.com/Fragify/fragify-node/blob/main/LICENSE)

</div>
