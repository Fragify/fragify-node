// Looks up orders: by your reference, by id, and all of them.
import { toNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();
const reference = `shop-${Date.now()}`;
await fragify.stars.buy({
  username: 'example',
  amount: 50,
  maxTotalNano: toNano('2'),
  reference,
});

// By your own name for it. null: it was never accepted.
const order = await fragify.orders.find(reference);
console.log(order?.status ?? 'There is no such order');

// By id.
if (order) console.log((await fragify.orders.get(order.id)).settlement);

// One page, newest first.
const page = await fragify.orders.list({ limit: 10 });
console.log(`${page.items.length} orders on the first page`);

// All orders of the last day. More pages are read as you get to them.
const yesterday = new Date(Date.now() - 86_400_000);
for await (const one of fragify.orders.iterate({ createdFrom: yesterday }))
  console.log(one.createdAt, one.productType, one.status, one.reference);
