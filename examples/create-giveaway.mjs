// Buys a prepaid Stars giveaway for a Telegram channel.
import { fromNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();

const { items } = await fragify.products.list();
const giveaways = items.find((p) => p.productType === 'STARS_GIVEAWAY');
const smallest = giveaways?.packages[0];
if (!giveaways?.available || !smallest) throw new Error('Giveaways are not on sale');

// For Premium, it is giveaways.premium with months and winners.
const goods = { channel: 'your_channel', amount: smallest.quantity, winners: 5 };
const quote = await fragify.giveaways.stars.quote(goods);
console.log(`${quote.quantity} Stars for 5 winners: ${fromNano(quote.totalNano)} TON at most`);

const order = await fragify.giveaways.stars.buy({
  ...goods,
  quoteId: quote.id,
  reference: `giveaway-${Date.now()}`,
});
const result = await fragify.orders.wait(order.id);
console.log(result.status);
// An admin of the channel now starts it in Telegram, under the boosts of the channel.
