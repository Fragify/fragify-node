import type { HttpClient, RequestOptions } from '../http.js';
import type { Balance, ProductList } from '../types.js';

export class BalanceResource {
  readonly #http: HttpClient;
  constructor(http: HttpClient) {
    this.#http = http;
  }

  /** What you can spend in GRAM (TON), and what is held for purchases that are not finished. */
  get(options?: RequestOptions): Promise<Balance> {
    return this.#http.request({ method: 'GET', path: '/balance' }, options);
  }
}

export class ProductsResource {
  readonly #http: HttpClient;
  constructor(http: HttpClient) {
    this.#http = http;
  }

  /** What is on sale, with its limits. Prices are approximate. A quote has the exact one. */
  list(options?: RequestOptions): Promise<ProductList> {
    return this.#http.request({ method: 'GET', path: '/products' }, options);
  }
}
