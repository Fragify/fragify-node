# Examples

Each file is a complete program. They need Node.js 20.6 or later and a **test key**, which you make in the [Fragify Mini App](https://t.me/FragifyApp). They refuse every other key, so they never cost anything.

```bash
npm install && npm run build
cp .env.example .env        # Put your test key into it
node --env-file=.env examples/balance.mjs
```

| File                                         | What it shows                                      |
| -------------------------------------------- | -------------------------------------------------- |
| [`balance.mjs`](balance.mjs)                 | What you can spend, in TON and in Stars            |
| [`prices.mjs`](prices.mjs)                   | What is on sale, and exact prices                  |
| [`buy-stars.mjs`](buy-stars.mjs)             | A whole purchase, from the recipient to the result |
| [`buy-premium.mjs`](buy-premium.mjs)         | A purchase at the price of a quote                 |
| [`send-gift.mjs`](send-gift.mjs)             | A Telegram gift with a message                     |
| [`buy-nft-gift.mjs`](buy-nft-gift.mjs)       | An NFT gift from Fragment                          |
| [`create-giveaway.mjs`](create-giveaway.mjs) | A giveaway for a channel                           |
| [`telegram-ads.mjs`](telegram-ads.mjs)       | Funds for a Telegram Ads account                   |
| [`transfer-ton.mjs`](transfer-ton.mjs)       | TON to another wallet                              |
| [`order-status.mjs`](order-status.mjs)       | Orders by reference, by id, and all of them        |
| [`webhook-server.mjs`](webhook-server.mjs)   | Webhooks, with their signature checked             |
| [`errors.mjs`](errors.mjs)                   | What can go wrong, and what to do                  |
| [`test-mode.mjs`](test-mode.mjs)             | The special names that a test key knows            |
