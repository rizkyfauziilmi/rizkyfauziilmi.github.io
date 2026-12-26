import type { SessionUser } from "@/lib/session/profile"

/** User-facing error when WebAuthn platform authentication is unsupported. */
export const FINGERPRINT_UNSUPPORTED_MESSAGE =
  "Fingerprint unlock is not available in this browser."
/** Default user-facing error when enrollment cannot complete. */
export const FINGERPRINT_ENROLL_ERROR_MESSAGE =
  "Fingerprint enrollment failed. Try again."
/** User-facing error when enrollment is cancelled or times out. */
export const FINGERPRINT_ENROLL_CANCELLED_MESSAGE =
  "Fingerprint enrollment was cancelled or timed out. Try again."
/** User-facing error when the authenticator cannot create the credential. */
export const FINGERPRINT_ENROLL_INVALID_STATE_MESSAGE =
  "Fingerprint enrollment could not be completed. Try again."
/** Default user-facing error when unlocking with fingerprint fails. */
export const FINGERPRINT_VERIFY_ERROR_MESSAGE =
  "Fingerprint verification failed. Try again or use your password."
/** User-facing error when verification is cancelled or times out. */
export const FINGERPRINT_VERIFY_CANCELLED_MESSAGE =
  "Fingerprint verification was cancelled or timed out. Try again or use your password."
/** User-facing error when the stored credential is no longer valid. */
export const FINGERPRINT_INVALID_CREDENTIAL_MESSAGE =
  "Fingerprint credential is no longer valid. Enroll fingerprint again."

const FINGERPRINT_TIMEOUT_MS = 60_000
const RANDOM_BYTES_LENGTH = 32
const RP_NAME = "KyraOS"

type ErrorContext = {
  fallback: string
  cancelled: string
  invalidState: string
}

const ENROLL_CONTEXT: ErrorContext = {
  fallback: FINGERPRINT_ENROLL_ERROR_MESSAGE,
  cancelled: FINGERPRINT_ENROLL_CANCELLED_MESSAGE,
  invalidState: FINGERPRINT_ENROLL_INVALID_STATE_MESSAGE,
}

const VERIFY_CONTEXT: ErrorContext = {
  fallback: FINGERPRINT_VERIFY_ERROR_MESSAGE,
  cancelled: FINGERPRINT_VERIFY_CANCELLED_MESSAGE,
  invalidState: FINGERPRINT_INVALID_CREDENTIAL_MESSAGE,
}

function isSecureContextAvailable() {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext === true &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.credentials)
  )
}

function getPublicKeyCredentialConstructor() {
  return typeof PublicKeyCredential === "undefined"
    ? undefined
    : PublicKeyCredential
}

/**
 * Reports whether this browser offers a user-verifying platform authenticator.
 * This checks availability only; a credential must still be enrolled.
 */
export async function isFingerprintUnlockSupported(): Promise<boolean> {
  if (!isSecureContextAvailable()) return false
  const PublicKeyCredentialConstructor = getPublicKeyCredentialConstructor()
  if (
    !PublicKeyCredentialConstructor ||
    typeof PublicKeyCredentialConstructor.isUserVerifyingPlatformAuthenticatorAvailable !==
      "function"
  ) {
    return false
  }
  try {
    return Boolean(
      await PublicKeyCredentialConstructor.isUserVerifyingPlatformAuthenticatorAvailable()
    )
  } catch {
    return false
  }
}

function createRandomBytes(length: number) {
  if (
    typeof crypto === "undefined" ||
    typeof crypto.getRandomValues !== "function"
  ) {
    throw new Error(FINGERPRINT_UNSUPPORTED_MESSAGE)
  }
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

function encodeBase64Url(bytes: Uint8Array) {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")
  const binary = atob(padded)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

function getErrorName(error: unknown): unknown {
  if (typeof error !== "object" || error === null) return undefined
  return (error as { name?: unknown }).name
}

function mapFingerprintError(error: unknown, context: ErrorContext): Error {
  const name = getErrorName(error)
  if (name === "SecurityError" || name === "NotSupportedError") {
    return new Error(FINGERPRINT_UNSUPPORTED_MESSAGE)
  }
  if (
    name === "NotAllowedError" ||
    name === "AbortError" ||
    name === "TimeoutError"
  ) {
    return new Error(context.cancelled)
  }
  if (name === "InvalidStateError") {
    return new Error(context.invalidState)
  }
  return new Error(context.fallback)
}

function validateClientData(
  response: AuthenticatorResponse | undefined,
  challenge: Uint8Array,
  expectedType: "webauthn.create" | "webauthn.get",
  fallback: string
) {
  if (!response?.clientDataJSON) throw new Error(fallback)

  let clientData: {
    type?: unknown
    challenge?: unknown
    origin?: unknown
  } | null
  try {
    clientData = JSON.parse(
      new TextDecoder().decode(response.clientDataJSON)
    ) as {
      type?: unknown
      challenge?: unknown
      origin?: unknown
    } | null
  } catch {
    throw new Error(fallback)
  }

  if (
    clientData?.type !== expectedType ||
    clientData.challenge !== encodeBase64Url(challenge) ||
    clientData.origin !== window.location.origin
  ) {
    throw new Error(fallback)
  }
}

function bytesEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false
  return left.every((value, index) => value === right[index])
}

/**
 * Registers a platform WebAuthn credential for this origin and returns its
 * base64url credential id. Biometric data never leaves the authenticator.
 */
export async function createFingerprintCredential(
  user: SessionUser
): Promise<string> {
  if (!(await isFingerprintUnlockSupported())) {
    throw new Error(FINGERPRINT_UNSUPPORTED_MESSAGE)
  }

  const challenge = createRandomBytes(RANDOM_BYTES_LENGTH)
  const userId = createRandomBytes(RANDOM_BYTES_LENGTH)
  let credential: Credential | null
  try {
    credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: RP_NAME },
        user: {
          id: userId,
          name: user.username,
          displayName: user.name,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          residentKey: "discouraged",
          userVerification: "required",
        },
        attestation: "none",
        timeout: FINGERPRINT_TIMEOUT_MS,
      },
    })
  } catch (error) {
    throw mapFingerprintError(error, ENROLL_CONTEXT)
  }

  const publicKeyCredential = credential as PublicKeyCredential | null
  if (!publicKeyCredential || publicKeyCredential.type !== "public-key") {
    throw new Error(FINGERPRINT_ENROLL_ERROR_MESSAGE)
  }
  validateClientData(
    publicKeyCredential.response,
    challenge,
    "webauthn.create",
    FINGERPRINT_ENROLL_ERROR_MESSAGE
  )
  return encodeBase64Url(new Uint8Array(publicKeyCredential.rawId))
}

/**
 * Verifies the stored credential through the platform authenticator, requiring
 * user verification (biometric or device unlock), without handling a password.
 */
export async function verifyFingerprintCredential(
  credentialId: string
): Promise<void> {
  if (!(await isFingerprintUnlockSupported())) {
    throw new Error(FINGERPRINT_UNSUPPORTED_MESSAGE)
  }

  let credentialBytes: Uint8Array<ArrayBuffer>
  try {
    credentialBytes = decodeBase64Url(credentialId)
  } catch {
    throw new Error(FINGERPRINT_VERIFY_ERROR_MESSAGE)
  }
  if (credentialBytes.length === 0) {
    throw new Error(FINGERPRINT_VERIFY_ERROR_MESSAGE)
  }

  const challenge = createRandomBytes(RANDOM_BYTES_LENGTH)
  let credential: Credential | null
  try {
    credential = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            type: "public-key",
            id: credentialBytes,
            transports: ["internal"],
          },
        ],
        userVerification: "required",
        timeout: FINGERPRINT_TIMEOUT_MS,
      },
    })
  } catch (error) {
    throw mapFingerprintError(error, VERIFY_CONTEXT)
  }

  const assertion = credential as PublicKeyCredential | null
  if (
    !assertion ||
    assertion.type !== "public-key" ||
    !bytesEqual(new Uint8Array(assertion.rawId), credentialBytes)
  ) {
    throw new Error(FINGERPRINT_VERIFY_ERROR_MESSAGE)
  }
  validateClientData(
    assertion.response,
    challenge,
    "webauthn.get",
    FINGERPRINT_VERIFY_ERROR_MESSAGE
  )
}
