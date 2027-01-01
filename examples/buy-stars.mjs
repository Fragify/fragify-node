// Buys Telegram Stars, from the recipient to the result.
import { fromNano, toNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();

// 1. Optional: show this name to your customer, so that they can make sure it is the right person.
const recipient = await fragify.stars.check('example');
if (recipient.result === 'INVALID') throw new Error('There is no such user');
console.log(`For ${recipient.displayName ?? recipient.recipientUsername}`);

// 2. Buy. Nothing above maxTotalNano is ever paid.
const order = await fragify.stars.buy({
  username: 'example',
  amount: 100,
  maxTotalNano: toNano('2.5'),
  // The number of the order in your own shop. Sent again, it never buys twice.
  reference: `shop-${Date.now()}`,
});
console.log(`Order ${order.id} is ${order.status}`);

// 3. Only COMPLETED means delivered.
const result = await fragify.orders.wait(order.id);
console.log(`${result.status}, ${fromNano(result.totalNano)} TON`);
