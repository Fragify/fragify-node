import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readdirSync } from 'node:fs';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MockApi, TEST_KEY, signed } from './support/mock-api.mjs';

/** The examples run as they are, against the built package and the fake API. Run the build first. */
let api: MockApi;
beforeAll(async () => {
  api = await MockApi.start();
});
afterAll(() => api.stop());
const run = promisify(execFile);
const env = (more: Record<string, string> = {}) => ({
  ...process.env,
  FRAGIFY_API_KEY: TEST_KEY,
  FRAGIFY_BASE_URL: api.baseURL,
  RECIPIENT_WALLET: 'UQYOUR_CUSTOMERS_TON_WALLET_ADDRESS_HERE________',
  ...more,
});
const programs = readdirSync('examples').filter(
  (name) => name.endsWith('.mjs') && !['client.mjs', 'webhook-server.mjs'].includes(name),
);

describe('examples', () => {
  it.concurrent.each(programs)('%s runs to its end', { timeout: 30_000 }, async (name) => {
    const { stdout, stderr } = await run(process.execPath, [`examples/${name}`], { env: env() });
    expect(stderr).toBe('');
    expect(stdout).not.toBe('');
  });

  it('refuse a real key before anything is sent', async () => {
    const real = { FRAGIFY_API_KEY: `fgm_0123456789.${'a'.repeat(43)}` };
    api.seen = [];
    await expect(
      run(process.execPath, ['examples/buy-stars.mjs'], { env: env(real) }),
    ).rejects.toThrow(/test key only/);
    expect(api.seen).toHaveLength(0);
  });

  it('webhook-server.mjs takes what is genuine only', async () => {
    const secret = 'mcs_not_a_real_secret';
    const server = spawn(process.execPath, ['examples/webhook-server.mjs'], {
      env: env({ FRAGIFY_WEBHOOK_SECRET: secret, PORT: '0' }),
    });
    try {
      let output = '';
      server.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
      await once(server.stdout, 'data');
      const port = /port (\d+)/.exec(output)?.[1] ?? '';
      const body = JSON.stringify({
        type: 'order.changed',
        orderId: '1',
        reference: 'shop-1',
        version: 2,
        status: 'COMPLETED',
      });
      const post = (key: string) =>
        fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body, headers: signed(key, body) });
      expect((await post('mcs_other')).status).toBe(400);
      expect((await post(secret)).status).toBe(204);
      expect((await post(secret)).status).toBe(204);
      expect(output.match(/Order shop-1 is COMPLETED/g)).toHaveLength(1);
    } finally {
      server.kill();
    }
  });
});
