import type { ApiRequest, HttpClient, RequestOptions } from '../http.js';
import { count, optional, referenceOf, text } from '../params.js';
import type { Page } from '../types.js';
import { waitFor, type WaitOptions } from '../wait.js';

export interface ListParams {
  /** Items on one page, up to 100. Default: 25. */
  limit?: number;
  /** `nextCursor` of the page before. */
  cursor?: string;
}

/** Orders, gifts and transfers are all looked up in the same way. */
export abstract class History<
  T extends { id: string; status: string },
  P extends ListParams = ListParams,
> {
  protected readonly http: HttpClient;
  protected abstract readonly path: string;
  /** Nothing more will change by itself after these. */
  protected abstract readonly final: readonly T['status'][];
  constructor(http: HttpClient) {
    this.http = http;
  }

  /** The latest state, by its `id`. */
  async get(id: string, options?: RequestOptions): Promise<T> {
    const path = `${this.path}/${encodeURIComponent(text('id', id))}`;
    return this.http.request({ method: 'GET', path }, options);
  }

  /** The one with this `reference` of yours, or `null` when it was never accepted. */
  async find(reference: string, options?: RequestOptions): Promise<T | null> {
    const query = { reference: referenceOf({ reference: text('reference', reference) }) };
    const page = await this.page(query, options);
    return page.items[0] ?? null;
  }

  /** One page, newest first. */
  async list(params: P = {} as P, options?: RequestOptions): Promise<Page<T>> {
    return this.page(this.queryOf(params), options);
  }

  /** All of them, newest first. It asks for the next page when it gets there. */
  async *iterate(params: P = {} as P, options?: RequestOptions): AsyncGenerator<T, void, void> {
    for (let cursor = params.cursor; ;) {
      const { items, nextCursor } = await this.list({ ...params, cursor }, options);
      yield* items;
      if (!nextCursor) return;
      cursor = nextCursor;
    }
  }

  /**
   * Asks again and again until it is finished, and returns it whether it went well or not, so look
   * at its `status`. For a shop with many orders, webhooks are the better way.
   */
  async wait(id: string, options: WaitOptions = {}): Promise<T> {
    return waitFor((o) => this.get(id, o), this.final, options);
  }

  protected queryOf({ limit, cursor }: P): NonNullable<ApiRequest['query']> {
    return {
      limit: optional(count, 'limit', limit),
      cursor: optional(text, 'cursor', cursor),
    };
  }

  private page(query: ApiRequest['query'], options?: RequestOptions): Promise<Page<T>> {
    return this.http.request({ method: 'GET', path: this.path, query }, options);
  }
}
