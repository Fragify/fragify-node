// Buys Telegram Premium at exactly the price that you have seen before.
import { fromNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();
const goods = { username: 'example', months: 3 };

const quote = await fragify.premium.quote(goods);
console.log(`3 months cost ${fromNano(quote.totalNano)} TON at most`);

const order = await fragify.premium.buy({
  ...goods,
  quoteId: quote.id,
  reference: `premium-${Date.now()}`,
  showSender: true, // The recipient sees your name.
});
const result = await fragify.orders.wait(order.id);
console.log(result.status);
