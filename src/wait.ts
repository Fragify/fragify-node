import { APIConnectionError, APIError, RequestAbortedError, WaitTimeoutError } from './errors.js';
import { milliseconds, type RequestOptions } from './http.js';
import { sleep } from './sleep.js';

export interface WaitOptions {
  /** The most milliseconds to wait for the result. Default: 5 minutes. */
  timeout?: number;
  /** Milliseconds between two looks. Default: 3 seconds. */
  interval?: number;
  /** Stops waiting. */
  signal?: AbortSignal;
}

/** Looks again and again until nothing more will change by itself. */
export async function waitFor<T extends { id: string; status: string }>(
  get: (options: RequestOptions) => Promise<T>,
  final: readonly T['status'][],
  { timeout = 300_000, interval = 3000, signal }: WaitOptions,
): Promise<T> {
  const until = Date.now() + milliseconds('timeout', timeout);
  const pause = milliseconds('interval', interval);
  for (let last: string | undefined; ;) {
    let next = pause;
    try {
      const now = await get({ signal });
      if (final.includes(now.status)) return now;
      last = now.status;
    } catch (error) {
      // A short trouble does not end a long wait.
      const passes =
        error instanceof APIError
          ? error.retryable
          : error instanceof APIConnectionError && !(error instanceof RequestAbortedError);
      if (!passes) throw error;
      if (error instanceof APIError) next = Math.max(pause, (error.retryAfter ?? 0) * 1000);
      if (Date.now() + next > until) throw error;
    }
    if (Date.now() + next > until)
      throw new WaitTimeoutError(
        `Still ${last ?? 'not known'} after ${timeout} ms. It goes on by itself, so ask again later`,
      );
    if (!(await sleep(next, signal))) throw new RequestAbortedError('The wait was aborted');
  }
}
