/** Computes a lowercase hexadecimal SHA-256 digest using Web Crypto. */
async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}

/**
 * Checks a plaintext value against a 64-character SHA-256 hex digest.
 * Returns `false` for malformed hashes or environments without Web Crypto.
 */
export async function isPasswordHash(value: string, passwordHash: string) {
  const normalizedHash = passwordHash.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(normalizedHash) || !globalThis.crypto?.subtle) {
    return false
  }
  return (await sha256Hex(value)) === normalizedHash
}
