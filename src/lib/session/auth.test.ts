import {
  AuthError,
  FINGERPRINT_NOT_ENROLLED_MESSAGE,
  INCORRECT_PASSWORD_MESSAGE,
  PASSWORD_NOT_SET_MESSAGE,
  verifyAuthProof,
  type AuthCredentials,
} from "@/lib/session/auth"
import {
  FINGERPRINT_VERIFY_ERROR_MESSAGE,
  FINGERPRINT_VERIFY_CANCELLED_MESSAGE,
} from "@/lib/session/fingerprint"

const RIZKY_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

const fingerprintMock = vi.hoisted(() => ({
  verifyFingerprintCredential: vi.fn<(credentialId: string) => Promise<void>>(),
}))

vi.mock("@/lib/session/fingerprint", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/session/fingerprint")>()
  return {
    ...actual,
    verifyFingerprintCredential: fingerprintMock.verifyFingerprintCredential,
  }
})

const passwordCredentials: AuthCredentials = {
  passwordHash: RIZKY_HASH,
  fingerprintCredentialId: null,
}

describe("verifyAuthProof", () => {
  beforeEach(() => {
    fingerprintMock.verifyFingerprintCredential.mockReset()
  })

  it("accepts a matching password proof", async () => {
    await expect(
      verifyAuthProof(
        { method: "password", password: "rizky0806" },
        passwordCredentials
      )
    ).resolves.toBeUndefined()
  })

  it("rejects a wrong password with an invalid-password AuthError", async () => {
    const promise = verifyAuthProof(
      { method: "password", password: "wrong" },
      passwordCredentials
    )
    await expect(promise).rejects.toMatchObject({
      name: "AuthError",
      code: "invalid-password",
      message: INCORRECT_PASSWORD_MESSAGE,
    })
    await expect(promise).rejects.toBeInstanceOf(AuthError)
  })

  it("rejects password proofs when no password is configured", async () => {
    await expect(
      verifyAuthProof(
        { method: "password", password: "rizky0806" },
        { passwordHash: null, fingerprintCredentialId: null }
      )
    ).rejects.toMatchObject({
      code: "password-not-set",
      message: PASSWORD_NOT_SET_MESSAGE,
    })
  })

  it("verifies fingerprint proofs through the stored credential", async () => {
    fingerprintMock.verifyFingerprintCredential.mockResolvedValue(undefined)
    await expect(
      verifyAuthProof(
        { method: "fingerprint" },
        { passwordHash: null, fingerprintCredentialId: "cred-1" }
      )
    ).resolves.toBeUndefined()
    expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledWith(
      "cred-1"
    )
  })

  it("rejects fingerprint proofs without an enrolled credential", async () => {
    await expect(
      verifyAuthProof({ method: "fingerprint" }, passwordCredentials)
    ).rejects.toMatchObject({
      code: "fingerprint-unavailable",
      message: FINGERPRINT_NOT_ENROLLED_MESSAGE,
    })
    expect(fingerprintMock.verifyFingerprintCredential).not.toHaveBeenCalled()
  })

  it("maps fingerprint verification failures to AuthError", async () => {
    fingerprintMock.verifyFingerprintCredential.mockRejectedValueOnce(
      new Error(FINGERPRINT_VERIFY_CANCELLED_MESSAGE)
    )
    await expect(
      verifyAuthProof(
        { method: "fingerprint" },
        { passwordHash: null, fingerprintCredentialId: "cred-1" }
      )
    ).rejects.toMatchObject({
      code: "fingerprint-unavailable",
      message: FINGERPRINT_VERIFY_CANCELLED_MESSAGE,
    })

    fingerprintMock.verifyFingerprintCredential.mockRejectedValueOnce("boom")
    await expect(
      verifyAuthProof(
        { method: "fingerprint" },
        { passwordHash: null, fingerprintCredentialId: "cred-1" }
      )
    ).rejects.toMatchObject({
      code: "fingerprint-unavailable",
      message: FINGERPRINT_VERIFY_ERROR_MESSAGE,
    })
  })
})
