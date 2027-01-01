import {
  APIConnectionError,
  APITimeoutError,
  InvalidArgumentError,
  InvalidResponseError,
  RequestAbortedError,
  apiError,
  type APIError,
  type FragifyError,
} from './errors.js';
import { sleep } from './sleep.js';
import { VERSION } from './version.js';

/** Settings for one call. They replace those of the client. */
export interface RequestOptions {
  /** Milliseconds to wait for each answer. */
  timeout?: number;
  /** How often a request is sent again when that is safe. `0` turns it off. */
  maxRetries?: number;
  /** Ends the request early. */
  signal?: AbortSignal;
}

export interface ApiRequest {
  method: 'GET' | 'POST';
  /** Below the base URL. */
  path: string;
  query?: Record<string, string | number | undefined>;
  body?: Record<string, unknown>;
  /** Set for everything that spends money or Stars. */
  order?: { reference: string; idempotencyKey?: string };
}

export interface HttpSettings {
  apiKey: string;
  baseURL: string;
  timeout: number;
  maxRetries: number;
  fetch: typeof globalThis.fetch;
}

/** Nobody should hang for longer than this because a server asked for patience. */
const LONGEST_WAIT_MS = 10_000;

export class HttpClient {
  readonly #settings: HttpSettings;

  constructor(settings: HttpSettings) {
    this.#settings = settings;
  }

  /**
   * Sends a request, and sends it again only when that cannot do harm. Requests that read have no
   * effect. Those that spend carry a name, for which the API acts once only, so every attempt is
   * the same bytes under the same name.
   */
  async request<T>(request: ApiRequest, options: RequestOptions = {}): Promise<T> {
    const settings = this.#settings;
    const { signal } = options;
    const timeout = milliseconds('timeout', options.timeout ?? settings.timeout);
    const maxRetries = retries(options.maxRetries ?? settings.maxRetries);
    const url = settings.baseURL + request.path + queryString(request.query);
    const body = request.body && JSON.stringify(request.body);
    const headers: Record<string, string> = {
      accept: 'application/json',
      'x-api-key': settings.apiKey,
      'user-agent': `fragify-node/${VERSION}`,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(request.order?.idempotencyKey === undefined
        ? {}
        : { 'idempotency-key': request.order.idempotencyKey }),
    };

    // Stays true once it was: a later refusal says nothing about an earlier attempt.
    let outcomeUnknown = false;
    for (let attempt = 0; ; attempt++) {
      const result = await this.#attempt<T>(url, request.method, headers, body, timeout, signal);
      if ('value' in result) return result.value;
      const { error, retryIn } = result;
      outcomeUnknown ||= result.unclear;
      if (retryIn !== undefined && attempt < maxRetries) {
        const delay = retryIn(attempt);
        if (delay <= LONGEST_WAIT_MS && (await sleep(delay, signal))) continue;
      }
      throw request.order ? explained(error, request.order.reference, outcomeUnknown) : error;
    }
  }

  async #attempt<T>(
    url: string,
    method: string,
    headers: Record<string, string>,
    body: string | undefined,
    timeout: number,
    signal: AbortSignal | undefined,
  ): Promise<{ value: T } | Failure> {
    const clock = AbortSignal.timeout(timeout);
    let response: Response;
    let text: string;
    try {
      response = await this.#settings.fetch(url, {
        method,
        headers,
        body,
        // A redirect would take the key to another address.
        redirect: 'manual',
        signal: signal ? AbortSignal.any([signal, clock]) : clock,
      });
      text = await response.text();
    } catch (cause) {
      if (signal?.aborted)
        return {
          error: new RequestAbortedError('The request was aborted', { cause }),
          unclear: true,
        };
      const error = clock.aborted
        ? new APITimeoutError(`No answer within ${timeout} ms`, { cause })
        : new APIConnectionError('The connection to Fragify failed', { cause });
      return { error, unclear: true, retryIn: backoff(500) };
    }

    const answer = parse(text);
    if (response.ok) {
      if (answer) return { value: answer as T };
      return {
        error: new InvalidResponseError(
          `The answer with HTTP ${response.status} is not a JSON object`,
        ),
        unclear: true,
      };
    }
    const error = refusal(response, answer);
    return {
      error,
      unclear: response.status >= 500,
      retryIn: error.retryable ? patience(error) : undefined,
    };
  }
}

interface Failure {
  error: FragifyError;
  /** The server may have carried out the request all the same. */
  unclear: boolean;
  /** Milliseconds until the next attempt. Missing: do not send it again. */
  retryIn?: (attempt: number) => number;
}

/** Doubles each time, with half of it left to chance, so that clients do not come back together. */
const backoff =
  (base: number) =>
  (attempt: number): number =>
    Math.min(base * 2 ** attempt, LONGEST_WAIT_MS) * (0.5 + Math.random() / 2);

function patience({ code, retryAfter }: APIError): (attempt: number) => number {
  if (retryAfter !== undefined) return () => retryAfter * 1000;
  // The transfer before this one needs some seconds.
  return backoff(code === 'TRANSFER_IN_PROGRESS' ? 4000 : 500);
}

function refusal(response: Response, answer: Record<string, unknown> | undefined): APIError {
  const { status, headers } = response;
  const said = (answer?.error ?? {}) as Record<string, unknown>;
  const known = typeof said.code === 'string' && typeof said.message === 'string';
  const wait = headers.get('retry-after');
  const shared = {
    status,
    requestId:
      typeof said.requestId === 'string'
        ? said.requestId
        : (headers.get('x-correlation-id') ?? undefined),
    retryAfter: wait !== null && /^\d+$/.test(wait) ? Number(wait) : undefined,
  };
  if (known)
    return apiError(said.message as string, {
      ...shared,
      code: said.code as string,
      retryable: said.retryable === true,
    });
  return apiError(`The server answered with HTTP ${status} and no reason`, {
    ...shared,
    code: 'UNKNOWN',
    retryable: status === 408 || status === 429 || status >= 500,
  });
}

function explained(error: FragifyError, reference: string, unknown: boolean): FragifyError {
  error.reference = reference;
  error.outcomeUnknown = unknown;
  if (unknown)
    error.message += `. It is not known whether the request with the reference "${reference}" was accepted. Look it up by this reference, or send the same request again with the same reference`;
  return error;
}

function parse(text: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

function queryString(query: ApiRequest['query'] = {}): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query))
    if (value !== undefined) search.set(name, String(value));
  return search.size > 0 ? `?${search.toString()}` : '';
}

/** The longest time that timers know. */
const MAX_MS = 2 ** 31 - 1;
export function milliseconds(name: string, value: number): number {
  if (Number.isFinite(value) && value > 0 && value <= MAX_MS) return Math.ceil(value);
  throw new InvalidArgumentError(`${name} must be a positive number of milliseconds`);
}
export function retries(value: number): number {
  if (Number.isSafeInteger(value) && value >= 0) return value;
  throw new InvalidArgumentError('maxRetries must be 0 or a positive whole number');
}
