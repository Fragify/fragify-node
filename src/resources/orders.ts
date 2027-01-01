import { optional, utc } from '../params.js';
import type { Order, OrderStatus } from '../types.js';
import { History, type ListParams } from './history.js';

export interface OrderListParams extends ListParams {
  /** Only orders in this state. */
  status?: OrderStatus;
  /** Only orders from this moment on. */
  createdFrom?: Date | string;
  /** Only orders before this moment. */
  createdTo?: Date | string;
}

/** Orders of Stars, Premium, Ads, NFT gifts and giveaways. */
export class OrdersResource extends History<Order, OrderListParams> {
  protected readonly path = '/orders';
  protected readonly final = [
    'COMPLETED',
    'FAILED',
    'EXPIRED',
    'CANCELLED',
    'MANUAL_REVIEW',
  ] as const;

  protected override queryOf(params: OrderListParams) {
    return {
      ...super.queryOf(params),
      status: params.status,
      createdFrom: optional(utc, 'createdFrom', params.createdFrom),
      createdTo: optional(utc, 'createdTo', params.createdTo),
    };
  }
}
