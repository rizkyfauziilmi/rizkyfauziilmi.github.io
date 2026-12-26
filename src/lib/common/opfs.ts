/** Returns whether the browser exposes the Origin Private File System. */
export function isOpfsSupported() {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.storage?.getDirectory === "function"
  )
}

/** Returns whether an error represents a missing OPFS entry. */
export function isNotFoundError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "NotFoundError"
  )
}
