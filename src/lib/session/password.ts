async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}

export async function isPasswordHash(value: string, passwordHash: string) {
  const normalizedHash = passwordHash.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(normalizedHash) || !globalThis.crypto?.subtle) {
    return false
  }
  return (await sha256Hex(value)) === normalizedHash
}
