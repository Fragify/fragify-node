// Sends a Telegram gift with a message from your own Telegram account, paid with its Stars.
import { fromNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();

const { items } = await fragify.gifts.list();
const gift = items.filter((g) => g.available).sort((a, b) => a.stars - b.stars)[0];
if (!gift) throw new Error('No gift is on sale');
console.log(`${gift.emoji} for ${gift.stars} Stars`);

const order = await fragify.gifts.send({
  giftId: gift.id,
  username: 'example',
  maxStars: gift.stars,
  message: 'Happy birthday!',
  reference: `gift-${Date.now()}`,
});
const result = await fragify.gifts.orders.wait(order.id);
// Only SENT means sent. With REVIEW, do not send it again: a person looks at it.
console.log(`${result.status}, fee ${fromNano(result.feeNano)} TON`);
