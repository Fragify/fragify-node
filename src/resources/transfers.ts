import type { RequestOptions } from '../http.js';
import type { NanoInput } from '../money.js';
import { amount, namesOf, optional, text, type IdempotencyNames } from '../params.js';
import type { Transfer, TransferStatus } from '../types.js';
import { History, type ListParams } from './history.js';

export interface TransferSendParams extends IdempotencyNames {
  /** The TON wallet that gets the money. */
  recipientWallet: string;
  /** What the wallet gets, in nanotons, such as `toNano('1.5')`. The network fee comes on top. */
  amountNano: NanoInput;
  /** Everybody can read it on the chain. Plain text, up to 120 bytes. Exchanges often need one. */
  comment?: string;
}
export interface TransferListParams extends ListParams {
  /** Only transfers in this state. */
  status?: TransferStatus;
}

/** TON from your balance to other wallets. Off until you turn it on in the Mini App. */
export class TransfersResource extends History<Transfer, TransferListParams> {
  protected readonly path = '/transfers';
  protected readonly final = ['SENT', 'FAILED', 'REVIEW'] as const;

  /**
   * Sends TON to a wallet. It cannot be taken back. The answer means that the transfer was
   * accepted. Only the status `SENT` means sent, see `transfers.wait`.
   */
  async send(params: TransferSendParams, options?: RequestOptions): Promise<Transfer> {
    const order = namesOf(params);
    const body = {
      reference: order.reference,
      recipientWallet: text('recipientWallet', params.recipientWallet),
      amountNano: amount('amountNano', params.amountNano),
      comment: optional(text, 'comment', params.comment),
    };
    return this.http.request({ method: 'POST', path: '/transfers', body, order }, options);
  }

  protected override queryOf(params: TransferListParams) {
    return { ...super.queryOf(params), status: params.status };
  }
}
