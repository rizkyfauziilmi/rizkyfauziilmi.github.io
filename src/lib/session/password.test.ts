import { z } from "zod"

import {
  CONFIRM_PASSWORD_MISMATCH_MESSAGE,
  CONFIRM_PASSWORD_REQUIRED_MESSAGE,
  CURRENT_PASSWORD_REQUIRED_MESSAGE,
  MIN_PASSWORD_LENGTH,
  NEW_PASSWORD_REQUIRED_MESSAGE,
  NEW_PASSWORD_TOO_SHORT_MESSAGE,
  PASSWORD_UNAVAILABLE_MESSAGE,
  changePasswordSchema,
  getFieldErrors,
  getZodErrorMessage,
  hashPassword,
  isPasswordHash,
  newPasswordSchema,
  normalizePasswordHash,
  onboardingPasswordSchema,
} from "@/lib/session/password"

const RIZKY_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

describe("password helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("hashes passwords as lowercase hex SHA-256 digests", async () => {
    expect(await hashPassword("rizky0806")).toBe(RIZKY_HASH)
    expect(await hashPassword("rizky0806")).toMatch(/^[0-9a-f]{64}$/)
  })

  it("verifies passwords against normalized hashes and rejects malformed ones", async () => {
    expect(await isPasswordHash("rizky0806", RIZKY_HASH)).toBe(true)
    expect(
      await isPasswordHash("rizky0806", ` ${RIZKY_HASH.toUpperCase()} `)
    ).toBe(true)
    expect(await isPasswordHash("rizky0806 ", RIZKY_HASH)).toBe(false)
    expect(await isPasswordHash("", RIZKY_HASH)).toBe(false)
    expect(await isPasswordHash("rizky0806", "not-a-hash")).toBe(false)
    expect(await isPasswordHash("rizky0806", "")).toBe(false)
  })

  it("reports Web Crypto unavailability when hashing", async () => {
    vi.stubGlobal("crypto", undefined)
    await expect(hashPassword("rizky0806")).rejects.toThrow(
      PASSWORD_UNAVAILABLE_MESSAGE
    )
    expect(await isPasswordHash("rizky0806", RIZKY_HASH)).toBe(false)
  })

  it("normalizes stored password hashes and rejects invalid values", () => {
    expect(normalizePasswordHash(` ${RIZKY_HASH.toUpperCase()} `)).toBe(
      RIZKY_HASH
    )
    expect(normalizePasswordHash("")).toBeNull()
    expect(normalizePasswordHash("a".repeat(63))).toBeNull()
    expect(normalizePasswordHash("g".repeat(64))).toBeNull()
    expect(normalizePasswordHash(123)).toBeNull()
    expect(normalizePasswordHash(null)).toBeNull()
    expect(normalizePasswordHash(undefined)).toBeNull()
  })

  it("collects the first error per requested form field", () => {
    const result = onboardingPasswordSchema.safeParse({
      password: "",
      confirmPassword: "",
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(
        getFieldErrors(result.error.issues, ["password", "confirmPassword"])
      ).toEqual({
        password: NEW_PASSWORD_REQUIRED_MESSAGE,
        confirmPassword: CONFIRM_PASSWORD_REQUIRED_MESSAGE,
      })
    }
    expect(
      getFieldErrors(
        [
          { path: ["password"], message: "first" },
          { path: ["password"], message: "second" },
          { path: ["other"], message: "ignored" },
        ],
        ["password", "confirmPassword"]
      )
    ).toEqual({ password: "first" })
  })

  it("returns the first Zod issue message or a fallback", () => {
    const failed = newPasswordSchema.safeParse("")
    expect(failed.success).toBe(false)
    if (!failed.success) {
      expect(getZodErrorMessage(failed.error, "fallback")).toBe(
        NEW_PASSWORD_REQUIRED_MESSAGE
      )
    }
    const short = newPasswordSchema.safeParse("short")
    if (!short.success) {
      expect(getZodErrorMessage(short.error, "fallback")).toBe(
        NEW_PASSWORD_TOO_SHORT_MESSAGE
      )
    }
    expect(getZodErrorMessage(new z.ZodError([]), "fallback")).toBe("fallback")
  })

  it("validates new passwords through Zod", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8)
    expect(newPasswordSchema.safeParse("").success).toBe(false)
    expect(newPasswordSchema.safeParse("1234567").success).toBe(false)
    expect(newPasswordSchema.safeParse("12345678").success).toBe(true)
    expect(newPasswordSchema.safeParse("a".repeat(8)).data).toBe("aaaaaaaa")
  })

  it("validates old and new passwords for password changes", () => {
    const emptyOld = changePasswordSchema.safeParse({
      oldPassword: "",
      newPassword: "new-password",
    })
    expect(emptyOld.success).toBe(false)
    if (!emptyOld.success) {
      expect(emptyOld.error.issues[0]?.message).toBe(
        CURRENT_PASSWORD_REQUIRED_MESSAGE
      )
    }

    const shortNew = changePasswordSchema.safeParse({
      oldPassword: "old-password",
      newPassword: "short",
    })
    expect(shortNew.success).toBe(false)
    if (!shortNew.success) {
      expect(shortNew.error.issues[0]?.message).toBe(
        NEW_PASSWORD_TOO_SHORT_MESSAGE
      )
    }

    expect(
      changePasswordSchema.safeParse({
        oldPassword: "old-password",
        newPassword: "new-password",
      }).success
    ).toBe(true)
  })

  it("validates onboarding password confirmation through Zod", () => {
    const missingConfirm = onboardingPasswordSchema.safeParse({
      password: "password",
      confirmPassword: "",
    })
    expect(missingConfirm.success).toBe(false)
    if (!missingConfirm.success) {
      expect(missingConfirm.error.issues[0]?.message).toBe(
        CONFIRM_PASSWORD_REQUIRED_MESSAGE
      )
    }

    const mismatch = onboardingPasswordSchema.safeParse({
      password: "password",
      confirmPassword: "different",
    })
    expect(mismatch.success).toBe(false)
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.message).toBe(
        CONFIRM_PASSWORD_MISMATCH_MESSAGE
      )
      expect(mismatch.error.issues[0]?.path).toEqual(["confirmPassword"])
    }

    const valid = onboardingPasswordSchema.safeParse({
      password: "password",
      confirmPassword: "password",
    })
    expect(valid.success).toBe(true)
  })
})
