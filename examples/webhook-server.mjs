// Receives webhooks and makes sure that they are from Fragify. Needs FRAGIFY_WEBHOOK_SECRET.
import { createServer } from 'node:http';
import { WebhookVerificationError, verifyWebhook } from 'fragify';

// In a real shop this is a table in your database: the last version of each order.
const versions = new Map();

const server = createServer(async (request, response) => {
  // The signature is made from the bytes as they arrived, so do not parse them before.
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);

  let event;
  try {
    event = verifyWebhook(Buffer.concat(chunks), request.headers);
  } catch (error) {
    if (!(error instanceof WebhookVerificationError)) throw error;
    response.writeHead(400).end();
    return;
  }

  // Answer at once, and do slow work later. Without a 2xx, the event comes again for 24 hours.
  response.writeHead(204).end();

  if (event.type === 'order.changed') {
    // Events can arrive twice or out of order. A higher version is newer.
    if (event.version <= (versions.get(event.orderId) ?? -1)) return;
    versions.set(event.orderId, event.version);
    console.log(`Order ${event.reference} is ${event.status}`);
  } else if (event.type === 'transfer.changed') {
    console.log(`Transfer ${event.reference} is ${event.status}`);
  } else {
    console.log(`Nothing to do for ${event.type}`);
  }
});

server.listen(Number(process.env.PORT ?? 3000), () => {
  const address = server.address();
  console.log(`Listening on port ${typeof address === 'object' ? address?.port : address}`);
});
