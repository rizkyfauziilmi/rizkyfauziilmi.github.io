import {
  FINGERPRINT_VERIFY_ERROR_MESSAGE,
  verifyFingerprintCredential,
} from "@/lib/session/fingerprint"
import { isPasswordHash } from "@/lib/session/password"

/** User-facing message when a supplied password does not match. */
export const INCORRECT_PASSWORD_MESSAGE = "Incorrect password"
/** User-facing message when no password has been configured yet. */
export const PASSWORD_NOT_SET_MESSAGE = "Password is not set."
/** User-facing message when fingerprint unlock has no stored credential. */
export const FINGERPRINT_NOT_ENROLLED_MESSAGE =
  "Fingerprint unlock is not enrolled. Use your password."

/** Sensor-independent identity proof accepted by protected actions. */
export type AuthProof =
  { method: "password"; password: string } | { method: "fingerprint" }

/** Stored credentials used to verify an {@link AuthProof}. */
export type AuthCredentials = {
  passwordHash: string | null
  fingerprintCredentialId: string | null
}

/** Machine-readable reason an {@link AuthProof} failed verification. */
export type AuthErrorCode =
  "invalid-password" | "password-not-set" | "fingerprint-unavailable"

/** Error raised when identity proof verification fails. */
export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode, message: string) {
    super(message)
    this.name = "AuthError"
    this.code = code
  }
}

/**
 * Verifies a password or fingerprint proof against stored credentials.
 * Password hashes are compared with SHA-256 and fingerprint proofs require an
 * enrolled credential and a successful platform-authenticator verification.
 */
export async function verifyAuthProof(
  proof: AuthProof,
  credentials: AuthCredentials
): Promise<void> {
  if (proof.method === "password") {
    if (!credentials.passwordHash) {
      throw new AuthError("password-not-set", PASSWORD_NOT_SET_MESSAGE)
    }
    const valid = await isPasswordHash(proof.password, credentials.passwordHash)
    if (!valid) {
      throw new AuthError("invalid-password", INCORRECT_PASSWORD_MESSAGE)
    }
    return
  }

  if (!credentials.fingerprintCredentialId) {
    throw new AuthError(
      "fingerprint-unavailable",
      FINGERPRINT_NOT_ENROLLED_MESSAGE
    )
  }
  try {
    await verifyFingerprintCredential(credentials.fingerprintCredentialId)
  } catch (caught: unknown) {
    throw new AuthError(
      "fingerprint-unavailable",
      caught instanceof Error && caught.message
        ? caught.message
        : FINGERPRINT_VERIFY_ERROR_MESSAGE
    )
  }
}
