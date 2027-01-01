import { afterAll, beforeAll, beforeEach } from 'vitest';
import { Fragify, type FragifyOptions } from '../../src/index.js';
import { MockApi, TEST_KEY } from './mock-api.mjs';

/** A fake API for one file of tests, empty before each of them. */
export function world() {
  let api: MockApi;
  beforeAll(async () => {
    api = await MockApi.start();
  });
  beforeEach(() => {
    api.reset();
  });
  afterAll(() => api.stop());
  return {
    get api() {
      return api;
    },
    client: (options: FragifyOptions = {}) =>
      new Fragify({ apiKey: TEST_KEY, baseURL: api.baseURL, ...options }),
  };
}

/** What a promise was refused with. */
export async function refused<E extends Error>(
  promise: Promise<unknown>,
  type: abstract new (...args: never[]) => E,
): Promise<E> {
  const error: unknown = await promise.then(
    () => new Error('It was not refused'),
    (e: unknown) => e,
  );
  if (error instanceof type) return error;
  throw error;
}
