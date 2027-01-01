// What a test key can do. Everything it answers is invented, and nothing is bought.
import { APIError, toNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();
const order = { amount: 100, maxTotalNano: toNano('2.5') };

// An ordinary order is COMPLETED after about five seconds and carries a mark.
const good = await fragify.stars.buy({ ...order, username: 'example' });
console.log(`test: ${good.test}`);
console.log(`example: ${(await fragify.orders.wait(good.id)).status}`);

// "fail" in the name: the order is accepted and ends as FAILED. The money comes back.
const bad = await fragify.stars.buy({ ...order, username: 'this_will_fail' });
const failed = await fragify.orders.wait(bad.id);
console.log(`this_will_fail: ${failed.status}, ${failed.failureCode}, ${failed.settlement}`);

// "notfound" in the name: the purchase is refused.
try {
  await fragify.stars.buy({ ...order, username: 'notfound' });
} catch (error) {
  if (!(error instanceof APIError)) throw error;
  console.log(`notfound: ${error.code}`);
}
