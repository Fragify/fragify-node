// Adds funds to a Telegram Ads account.
import { toNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();
// Copy this link from the part of Telegram Ads where you add funds.
const account = 'https://fragment.com/ads/pay?account=YOUR_ADS_CODE_HERE';

// A top-up cannot be taken back, so look at the name of the account first.
const { result: found, displayName } = await fragify.ads.check(account);
if (found !== 'VALID') throw new Error('The ads account was not found');
console.log(`Account: ${displayName ?? 'without a name'}`);

const order = await fragify.ads.topUp({
  account,
  amountNano: toNano('5'), // All of it reaches the account.
  maxTotalNano: toNano('5.05'), // The network fee comes on top.
  reference: `ads-${Date.now()}`,
});
const result = await fragify.orders.wait(order.id);
console.log(result.status);
