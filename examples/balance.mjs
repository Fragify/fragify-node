// What you can spend, in TON and in Stars.
import { fromNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();

// Pays for Stars, Premium, Ads, NFT gifts, giveaways, transfers and the fee of Telegram gifts.
const balance = await fragify.balance.get();
console.log(`Available: ${fromNano(balance.availableNano)} TON`);
console.log(`On hold:   ${fromNano(balance.purchaseHeldNano)} TON`);

// The Stars of your connected Telegram account. They pay for Telegram gifts only.
const { stars, limits } = await fragify.gifts.balance();
console.log(`Stars:     ${stars}, of which ${limits.leftTodayStars} can still be spent today`);
