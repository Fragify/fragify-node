// What can go wrong, and what to do about it.
import { APIConnectionError, APIError, InvalidArgumentError, toNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();

/** @param {string} username @param {string} ton */
async function tryToBuy(username, ton) {
  try {
    const order = await fragify.stars.buy({
      username,
      amount: 100,
      maxTotalNano: toNano(ton),
      reference: `shop-${Date.now()}`,
    });
    console.log(`Order ${order.id} is ${order.status}`);
  } catch (error) {
    if (error instanceof InvalidArgumentError) {
      // Nothing was sent.
      console.log(`Wrong argument: ${error.message}`);
    } else if (error instanceof APIError && !error.outcomeUnknown) {
      // A clear no: nothing was bought.
      switch (error.code) {
        case 'INVALID_RECIPIENT':
          console.log('There is no such user');
          break;
        case 'PRICE_CHANGED':
          console.log('The price is above what you agreed to');
          break;
        case 'INSUFFICIENT_FUNDS':
          console.log('Add funds first');
          break;
        default:
          console.log(`${error.code}: ${error.message} (request ${error.requestId})`);
      }
    } else if (error instanceof APIError || error instanceof APIConnectionError) {
      // Nobody can tell whether it was bought. Look, and never buy with a new reference.
      const order = error.reference && (await fragify.orders.find(error.reference));
      console.log(order ? `It was bought: ${order.id}` : 'It was not bought');
    } else {
      throw error;
    }
  }
}

await tryToBuy('example', '2.5');
await tryToBuy('notfound', '2.5');
await tryToBuy('example', '0.1');
await tryToBuy('example', 'a lot');
