/** Every code that the API gives today. Later versions of the API may add more. */
export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'CONNECTION_REQUIRED'
  | 'FORWARDING_OFF'
  | 'IP_NOT_ALLOWED'
  | 'TRANSFERS_OFF'
  | 'MERCHANT_SUSPENDED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'REFERENCE_REUSED'
  | 'QUOTE_EXPIRED'
  | 'QUOTE_MISMATCH'
  | 'PRICE_CHANGED'
  | 'LIMIT_EXCEEDED'
  | 'TRANSFER_IN_PROGRESS'
  | 'INVALID_RECIPIENT'
  | 'INVALID_QUANTITY'
  | 'PRODUCT_UNAVAILABLE'
  | 'INSUFFICIENT_FUNDS'
  | 'RATE_LIMITED'
  | 'INTERNAL'
  | 'UNAVAILABLE';

/** The base of every error that this package throws. */
export class FragifyError extends Error {
  /** Your name for the purchase, gift or transfer that this error is about. */
  reference?: string;
  /**
   * `true`: the purchase, gift or transfer may have been accepted, although no clear answer came.
   * Look it up by its `reference`, or send the same request again with the same `reference`.
   * Never send it with a new one.
   */
  outcomeUnknown = false;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** An argument is missing or wrong. Nothing was sent. */
export class InvalidArgumentError extends FragifyError {}

/** No answer arrived: no connection, or it broke. */
export class APIConnectionError extends FragifyError {}

/** No answer arrived in time. */
export class APITimeoutError extends APIConnectionError {}

/** Your own `signal` ended the request. */
export class RequestAbortedError extends APIConnectionError {}

/** The server said yes, but its answer cannot be read. */
export class InvalidResponseError extends FragifyError {}

/** `wait` gave up. The order, gift or transfer itself goes on. */
export class WaitTimeoutError extends FragifyError {}

/** A webhook is not from Fragify, was changed on its way, or is too old. */
export class WebhookVerificationError extends FragifyError {}

export interface APIErrorFields {
  status: number;
  code: string;
  retryable: boolean;
  requestId?: string;
  retryAfter?: number;
}

/** The API refused the request. Look at `code` to decide what to do. */
export class APIError extends FragifyError {
  /** The HTTP status. */
  readonly status: number;
  /** Why, in a form for programs. `UNKNOWN` when something in front of the API answered. */
  readonly code: ErrorCode | (string & {});
  /** The same request may succeed later, unchanged. */
  readonly retryable: boolean;
  /** Name this when you ask for help. */
  readonly requestId?: string;
  /** How many seconds the server wants you to wait. */
  readonly retryAfter?: number;

  constructor(message: string, fields: APIErrorFields) {
    super(message);
    this.status = fields.status;
    this.code = fields.code;
    this.retryable = fields.retryable;
    this.requestId = fields.requestId;
    this.retryAfter = fields.retryAfter;
  }
}

/** 400: a field is missing or wrong. The message names it. */
export class BadRequestError extends APIError {}
/** 401: the API key is missing, wrong or revoked. */
export class AuthenticationError extends APIError {}
/** 403: the key may not do this, or something has to be turned on first. See `code`. */
export class PermissionDeniedError extends APIError {}
/** 404: there is nothing with this id. */
export class NotFoundError extends APIError {}
/** 409: not possible in the current state, such as a higher price or a used reference. See `code`. */
export class ConflictError extends APIError {}
/** 422: the recipient, the amount, the product or your balance does not allow it. See `code`. */
export class UnprocessableRequestError extends APIError {}
/** 429: too many requests. */
export class RateLimitError extends APIError {}
/** 500 and above: the error is on the side of the service. */
export class ServerError extends APIError {}

export function apiError(message: string, fields: APIErrorFields): APIError {
  const { status } = fields;
  const Type =
    status >= 500
      ? ServerError
      : ({
          400: BadRequestError,
          401: AuthenticationError,
          403: PermissionDeniedError,
          404: NotFoundError,
          409: ConflictError,
          422: UnprocessableRequestError,
          429: RateLimitError,
        }[status] ?? APIError);
  return new Type(message, fields);
}
