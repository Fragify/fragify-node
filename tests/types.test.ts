import { expectTypeOf, it } from 'vitest';
import type {
  Fragify,
  NftGiftOrder,
  Order,
  StarsBuyParams,
  StarsOrder,
  WebhookEvent,
} from '../src/index.js';

/** Checked by `npm run typecheck`. Nothing in here runs against the API. */
it('the types lead to correct calls', () => {
  const goods = { username: 'example', amount: 100 };
  expectTypeOf({ ...goods, maxTotalNano: 1n }).toExtend<StarsBuyParams>();
  expectTypeOf({ ...goods, quoteId: 'id' }).toExtend<StarsBuyParams>();
  // Without a price that you agree to, it is no purchase.
  expectTypeOf(goods).not.toExtend<StarsBuyParams>();
  // A number cannot hold every amount.
  expectTypeOf({ ...goods, maxTotalNano: 1 }).not.toExtend<StarsBuyParams>();

  expectTypeOf<ReturnType<Fragify['stars']['buy']>>().resolves.toEqualTypeOf<StarsOrder>();
  expectTypeOf<Extract<Order, { productType: 'NFT_GIFT' }>>().toEqualTypeOf<NftGiftOrder>();
  expectTypeOf<
    Extract<WebhookEvent, { type: 'transfer.changed' }>['transactionHash']
  >().toEqualTypeOf<string | null>();
});
