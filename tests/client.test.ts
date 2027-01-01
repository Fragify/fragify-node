import { inspect } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Fragify, InvalidArgumentError, VERSION } from '../src/index.js';
import packageJson from '../package.json' with { type: 'json' };
import { TEST_KEY } from './support/mock-api.mjs';
import { world } from './support/world.js';

const w = world();
const { client } = w;
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the client', () => {
  it('reads its settings from the environment', async () => {
    vi.stubEnv('FRAGIFY_API_KEY', TEST_KEY);
    vi.stubEnv('FRAGIFY_BASE_URL', `${w.api.baseURL}/`);
    const balance = await new Fragify().balance.get();
    expect(balance.availableNano).toBe('1000000000000');
  });

  it('says so when the key is missing or cannot be right', () => {
    vi.stubEnv('FRAGIFY_API_KEY', '');
    expect(() => new Fragify()).toThrow(/FRAGIFY_API_KEY/);
    const error = (() => {
      try {
        return new Fragify({ apiKey: 'secret\nkey' });
      } catch (e) {
        return e as Error;
      }
    })() as Error;
    expect(error).toBeInstanceOf(InvalidArgumentError);
    expect(error.message).not.toContain('secret');
  });

  it('knows a test key', () => {
    expect(client().isTest).toBe(true);
    expect(client({ apiKey: `fgm_0123456789.${'a'.repeat(43)}` }).isTest).toBe(false);
  });

  it('never shows the key', () => {
    expect(inspect(client(), { depth: 10, showHidden: true })).not.toContain(TEST_KEY);
    expect(JSON.stringify(client())).not.toContain(TEST_KEY);
  });

  it('sends the key only over an encrypted connection', () => {
    for (const baseURL of ['http://fragify.dev/api/v1', 'fragify.dev', 'ftp://localhost'])
      expect(() => client({ baseURL }), baseURL).toThrow(/https/);
    expect(client({ baseURL: 'https://example.com/api/v1' })).toBeInstanceOf(Fragify);
  });

  it.each([{ timeout: 0 }, { timeout: NaN }, { maxRetries: -1 }, { maxRetries: 1.5 }])(
    'refuses %o',
    (options) => {
      expect(() => client(options)).toThrow(InvalidArgumentError);
    },
  );

  it('names itself and its version', async () => {
    await client().balance.get();
    expect(VERSION).toBe(packageJson.version);
    expect(w.api.seen[0]?.headers['user-agent']).toBe(`fragify-node/${VERSION}`);
    expect(w.api.seen[0]?.headers['x-api-key']).toBe(TEST_KEY);
  });

  it('uses a fetch of your own', async () => {
    const own = vi.fn(globalThis.fetch);
    await client({ fetch: own }).products.list();
    expect(own).toHaveBeenCalledOnce();
  });
});
