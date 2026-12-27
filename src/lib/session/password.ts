import { z } from "zod"

/** Minimum length accepted for a new lock-screen password. */
export const MIN_PASSWORD_LENGTH = 8

/** User-facing error when password hashing cannot run in this browser. */
export const PASSWORD_UNAVAILABLE_MESSAGE =
  "Password hashing is not available in this browser."
/** Validation message for short new passwords. */
export const NEW_PASSWORD_TOO_SHORT_MESSAGE = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
/** Validation message for a missing new password. */
export const NEW_PASSWORD_REQUIRED_MESSAGE = "Enter a new password."
/** Validation message for a missing confirmation password. */
export const CONFIRM_PASSWORD_REQUIRED_MESSAGE = "Please confirm your password."
/** Validation message when confirmation does not match. */
export const CONFIRM_PASSWORD_MISMATCH_MESSAGE = "Passwords do not match."
/** Validation message for a missing current password. */
export const CURRENT_PASSWORD_REQUIRED_MESSAGE = "Enter your current password."

/** Zod schema for a new lock-screen password. */
export const newPasswordSchema = z
  .string()
  .min(1, NEW_PASSWORD_REQUIRED_MESSAGE)
  .min(MIN_PASSWORD_LENGTH, NEW_PASSWORD_TOO_SHORT_MESSAGE)

/** Zod schema for changing the password with the current password. */
export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, CURRENT_PASSWORD_REQUIRED_MESSAGE),
  newPassword: newPasswordSchema,
})

/** Validated fields for changing the password. */
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>

/** Zod schema for creating the initial password during onboarding. */
export const onboardingPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, CONFIRM_PASSWORD_REQUIRED_MESSAGE),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: CONFIRM_PASSWORD_MISMATCH_MESSAGE,
    path: ["confirmPassword"],
  })

/** Validated fields for the onboarding password step. */
export type OnboardingPasswordValues = z.infer<typeof onboardingPasswordSchema>

const passwordHashSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[0-9a-f]{64}$/)

/** Normalizes a stored password hash, returning `null` for malformed values. */
export function normalizePasswordHash(value: unknown) {
  const parsed = passwordHashSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** Collects the first Zod issue message per selected form field. */
export function getFieldErrors<T extends string>(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
  fields: readonly T[]
): Partial<Record<T, string>> {
  const errors: Partial<Record<T, string>> = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (typeof field === "string" && fields.includes(field as T)) {
      const key = field as T
      if (!errors[key]) errors[key] = issue.message
    }
  }
  return errors
}

/** Returns the first Zod issue message, with a fallback for empty errors. */
export function getZodErrorMessage(
  error: z.ZodError,
  fallback: string
): string {
  return error.issues[0]?.message ?? fallback
}

/** Computes a lowercase hexadecimal SHA-256 digest using Web Crypto. */
export async function hashPassword(value: string) {
  if (!globalThis.crypto?.subtle) {
    throw new Error(PASSWORD_UNAVAILABLE_MESSAGE)
  }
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
  const normalizedHash = normalizePasswordHash(passwordHash)
  if (!normalizedHash || !globalThis.crypto?.subtle) {
    return false
  }
  return (await hashPassword(value)) === normalizedHash
}
