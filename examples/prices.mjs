// What is on sale, and what it costs.
import { fromNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();

// The list has limits and approximate prices.
const { items } = await fragify.products.list();
for (const product of items) {
  if (!product.available) continue;
  switch (product.productType) {
    case 'STARS':
      console.log(`Stars: ${product.minQuantity} to ${product.maxQuantity}`);
      break;
    case 'PREMIUM':
      for (const { months, priceNano } of product.options)
        console.log(`Premium, ${months} months: about ${fromNano(priceNano)} TON`);
      break;
  }
}

// A quote has the exact price. It reserves nothing and holds for a few minutes.
const quote = await fragify.stars.quote({ username: 'example', amount: 100 });
console.log(`100 Stars: ${fromNano(quote.totalNano)} TON at most, until ${quote.expiresAt}`);
