import ky, { isHTTPError, isTimeoutError } from "ky"

/** Error categories raised by the shared fetch helpers. */
export type FetchErrorKind = "http" | "network" | "timeout" | "parse" | "abort"

type FetchErrorOptions = {
  kind: FetchErrorKind
  status?: number
  cause?: unknown
}

/** Typed error carrying the failure category and optional HTTP status. */
export class FetchError extends Error {
  readonly kind: FetchErrorKind
  readonly status?: number

  constructor(message: string, options: FetchErrorOptions) {
    super(message, { cause: options.cause })
    this.name = "FetchError"
    this.kind = options.kind
    this.status = options.status
  }
}

export type FetchOptions = {
  signal?: AbortSignal
  timeoutMs?: number
  headers?: HeadersInit
}

/** Default request timeout applied when callers omit `timeoutMs`. */
export const DEFAULT_FETCH_TIMEOUT_MS = 10_000

const http = ky.create({ retry: 0, timeout: DEFAULT_FETCH_TIMEOUT_MS })

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError"
}

function toFetchError(error: unknown, signal?: AbortSignal): FetchError {
  if (signal?.aborted || isAbortError(error)) {
    return new FetchError("Request aborted", { kind: "abort", cause: error })
  }
  if (isTimeoutError(error)) {
    return new FetchError("Request timed out", {
      kind: "timeout",
      cause: error,
    })
  }
  if (isHTTPError(error)) {
    return new FetchError(
      `Request failed with status ${error.response.status}`,
      { kind: "http", status: error.response.status, cause: error }
    )
  }
  return new FetchError("Network request failed", {
    kind: "network",
    cause: error,
  })
}

/**
 * Fetches a URL with ky and returns its plain text body.
 * Rejects with a typed FetchError for HTTP, network, timeout, abort, and parse failures.
 */
export async function fetchText(
  url: string,
  options: FetchOptions = {}
): Promise<string> {
  if (options.signal?.aborted) {
    throw new FetchError("Request aborted", { kind: "abort" })
  }
  try {
    return await http
      .get(url, {
        signal: options.signal,
        timeout: options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS,
        headers: options.headers,
      })
      .text()
  } catch (error) {
    throw toFetchError(error, options.signal)
  }
}

/** Fetches a URL and returns its binary body as an ArrayBuffer. */
export async function fetchArrayBuffer(
  url: string,
  options: FetchOptions = {}
): Promise<ArrayBuffer> {
  if (options.signal?.aborted) {
    throw new FetchError("Request aborted", { kind: "abort" })
  }
  try {
    return await http
      .get(url, {
        signal: options.signal,
        timeout: options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS,
        headers: options.headers,
      })
      .arrayBuffer()
  } catch (error) {
    throw toFetchError(error, options.signal)
  }
}

/** Fetches a URL and parses its JSON body, raising a typed parse error on failure. */
export async function fetchJson<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const text = await fetchText(url, options)
  try {
    return JSON.parse(text) as T
  } catch (error) {
    throw new FetchError("Invalid JSON response", {
      kind: "parse",
      cause: error,
    })
  }
}
