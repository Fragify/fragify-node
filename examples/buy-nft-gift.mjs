// Buys an NFT gift from Fragment at its fixed price.
import { fromNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();
const link = 'https://fragment.com/gift/icecream-106934';

const gift = await fragify.nftGifts.check(link);
if (!gift.forSale) throw new Error('This gift has no fixed price, for example in an auction');
console.log(`${gift.displayName}: ${fromNano(gift.priceNano ?? '0')} TON`);
for (const { name, value, rarity } of gift.attributes)
  console.log(`  ${name}: ${value} (${rarity ?? 'unknown'})`);

const quote = await fragify.nftGifts.quote({ gift: link });
const order = await fragify.nftGifts.buy({
  gift: link,
  quoteId: quote.id,
  reference: `nft-${Date.now()}`,
  // To send it on to your customer by itself, turn on automatic forwarding in the bot and add:
  // recipientWallet: 'UQ…',
});
const result = await fragify.orders.wait(order.id);
console.log(result.status);
