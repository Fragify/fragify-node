// Sends TON from your balance to another wallet.
//
// With a real key, you first turn transfers on in the Mini App, with limits and allowed IPs.
// A transfer cannot be taken back.
import { fromNano, toNano } from 'fragify';
import { testClient } from './client.mjs';

const fragify = testClient();
const recipientWallet = process.env.RECIPIENT_WALLET;
if (!recipientWallet)
  throw new Error('Set RECIPIENT_WALLET to the address of a TON wallet of yours');

const transfer = await fragify.transfers.send({
  recipientWallet,
  amountNano: toNano('1.5'),
  comment: 'Invoice 1001', // Everybody can read it on the chain.
  reference: `transfer-${Date.now()}`,
});

const result = await fragify.transfers.wait(transfer.id);
switch (result.status) {
  case 'SENT':
    console.log(`Sent, and the network took ${fromNano(result.networkFeeNano ?? '0')} TON`);
    break;
  case 'FAILED':
    console.log('Nothing was sent, and the money is back in your balance');
    break;
  default:
    console.log('Nobody can tell yet. Do not send it again: a person looks at it');
}
