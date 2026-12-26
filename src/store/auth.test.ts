// @vitest-environment jsdom
import {
  AuthError,
  FINGERPRINT_NOT_ENROLLED_MESSAGE,
  INCORRECT_PASSWORD_MESSAGE,
  PASSWORD_NOT_SET_MESSAGE,
} from "@/lib/session/auth"
import {
  NEW_PASSWORD_REQUIRED_MESSAGE,
  NEW_PASSWORD_TOO_SHORT_MESSAGE,
  CURRENT_PASSWORD_REQUIRED_MESSAGE,
  hashPassword,
} from "@/lib/session/password"
import {
  ONBOARDING_PASSWORD_MISSING_MESSAGE,
  PASSWORD_ALREADY_SET_MESSAGE,
  useAuthStore,
} from "@/store/auth"
import { useSettingsStore } from "@/store/settings"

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

describe("useAuthStore", () => {
  beforeEach(() => {
    window.localStorage.clear()
    fingerprintMock.verifyFingerprintCredential.mockReset()
  })

  it("starts without a password and not onboarded", () => {
    expect(useAuthStore.getInitialState()).toMatchObject({
      passwordHash: null,
      onboarded: false,
    })
  })

  it("sets the initial password after Zod validation", async () => {
    await expect(
      useAuthStore.getState().setInitialPassword("")
    ).rejects.toThrow(NEW_PASSWORD_REQUIRED_MESSAGE)
    await expect(
      useAuthStore.getState().setInitialPassword("short")
    ).rejects.toThrow(NEW_PASSWORD_TOO_SHORT_MESSAGE)
    expect(useAuthStore.getState().passwordHash).toBeNull()

    await useAuthStore.getState().setInitialPassword("rizky0806")
    expect(useAuthStore.getState()).toMatchObject({
      passwordHash: RIZKY_HASH,
      onboarded: false,
    })
  })

  it("rejects creating a second initial password, including concurrent attempts", async () => {
    useAuthStore.setState({ passwordHash: RIZKY_HASH })
    await expect(
      useAuthStore.getState().setInitialPassword("another-password")
    ).rejects.toThrow(PASSWORD_ALREADY_SET_MESSAGE)

    useAuthStore.setState({ passwordHash: null })
    const results = await Promise.allSettled([
      useAuthStore.getState().setInitialPassword("first-password"),
      useAuthStore.getState().setInitialPassword("second-password"),
    ])
    expect(
      results.filter((result) => result.status === "fulfilled")
    ).toHaveLength(1)
    const rejected = results.find((result) => result.status === "rejected")
    expect(rejected).toMatchObject({
      status: "rejected",
      reason: expect.objectContaining({
        message: PASSWORD_ALREADY_SET_MESSAGE,
      }),
    })
  })

  it("completes onboarding only after a password has been set", () => {
    expect(() => useAuthStore.getState().completeOnboarding()).toThrow(
      ONBOARDING_PASSWORD_MISSING_MESSAGE
    )
    expect(useAuthStore.getState().onboarded).toBe(false)

    useAuthStore.setState({ passwordHash: RIZKY_HASH })
    useAuthStore.getState().completeOnboarding()
    expect(useAuthStore.getState().onboarded).toBe(true)
  })

  it("changes the password only with valid input and a matching old password", async () => {
    useAuthStore.setState({ passwordHash: RIZKY_HASH, onboarded: true })

    await expect(
      useAuthStore.getState().changePassword("", "new-password")
    ).rejects.toThrow(CURRENT_PASSWORD_REQUIRED_MESSAGE)
    await expect(
      useAuthStore.getState().changePassword("rizky0806", "short")
    ).rejects.toThrow(NEW_PASSWORD_TOO_SHORT_MESSAGE)

    const wrong = useAuthStore
      .getState()
      .changePassword("wrong-password", "new-password")
    await expect(wrong).rejects.toMatchObject({
      code: "invalid-password",
      message: INCORRECT_PASSWORD_MESSAGE,
    })
    await expect(wrong).rejects.toBeInstanceOf(AuthError)

    await useAuthStore.getState().changePassword("rizky0806", "new-password")
    const expectedHash = await hashPassword("new-password")
    expect(useAuthStore.getState().passwordHash).toBe(expectedHash)
    await expect(
      useAuthStore
        .getState()
        .verifyProof({ method: "password", password: "rizky0806" })
    ).rejects.toThrow(INCORRECT_PASSWORD_MESSAGE)
    await expect(
      useAuthStore
        .getState()
        .verifyProof({ method: "password", password: "new-password" })
    ).resolves.toBeUndefined()
  })

  it("rejects password changes before a password is configured", async () => {
    await expect(
      useAuthStore.getState().changePassword("rizky0806", "new-password")
    ).rejects.toThrow(PASSWORD_NOT_SET_MESSAGE)
  })

  it("verifies password and fingerprint proofs using stored credentials", async () => {
    useAuthStore.setState({ passwordHash: RIZKY_HASH, onboarded: true })

    await expect(
      useAuthStore
        .getState()
        .verifyProof({ method: "password", password: "wrong" })
    ).rejects.toThrow(INCORRECT_PASSWORD_MESSAGE)

    await expect(
      useAuthStore.getState().verifyProof({ method: "fingerprint" })
    ).rejects.toThrow(FINGERPRINT_NOT_ENROLLED_MESSAGE)

    useSettingsStore.setState({
      fingerprintEnabled: false,
      fingerprintCredentialId: "cred-1",
    })
    await expect(
      useAuthStore.getState().verifyProof({ method: "fingerprint" })
    ).rejects.toThrow(FINGERPRINT_NOT_ENROLLED_MESSAGE)

    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    fingerprintMock.verifyFingerprintCredential.mockResolvedValue(undefined)
    await useAuthStore.getState().verifyProof({ method: "fingerprint" })
    expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledWith(
      "cred-1"
    )
  })

  it("persists only the password hash and onboarding status", () => {
    useAuthStore.setState({ passwordHash: RIZKY_HASH, onboarded: true })
    const partialize = useAuthStore.persist.getOptions().partialize
    expect(partialize?.(useAuthStore.getState())).toEqual({
      passwordHash: RIZKY_HASH,
      onboarded: true,
    })
  })

  it("normalizes persisted auth state on rehydration", async () => {
    window.localStorage.setItem(
      "auth",
      JSON.stringify({
        state: {
          passwordHash: ` ${RIZKY_HASH.toUpperCase()} `,
          onboarded: true,
        },
        version: 0,
      })
    )
    await useAuthStore.persist.rehydrate()
    expect(useAuthStore.getState()).toMatchObject({
      passwordHash: RIZKY_HASH,
      onboarded: true,
    })

    window.localStorage.setItem(
      "auth",
      JSON.stringify({
        state: { passwordHash: "invalid", onboarded: true },
        version: 0,
      })
    )
    await useAuthStore.persist.rehydrate()
    expect(useAuthStore.getState()).toMatchObject({
      passwordHash: null,
      onboarded: false,
    })

    window.localStorage.setItem(
      "auth",
      JSON.stringify({
        state: { passwordHash: RIZKY_HASH, onboarded: false },
        version: 0,
      })
    )
    await useAuthStore.persist.rehydrate()
    expect(useAuthStore.getState()).toMatchObject({
      passwordHash: RIZKY_HASH,
      onboarded: false,
    })

    window.localStorage.setItem(
      "auth",
      JSON.stringify({
        state: { passwordHash: RIZKY_HASH, onboarded: "yes" },
        version: 0,
      })
    )
    await useAuthStore.persist.rehydrate()
    expect(useAuthStore.getState()).toMatchObject({
      passwordHash: RIZKY_HASH,
      onboarded: false,
    })

    window.localStorage.setItem(
      "auth",
      JSON.stringify({ state: "corrupt", version: 0 })
    )
    await useAuthStore.persist.rehydrate()
    expect(useAuthStore.getState()).toMatchObject({
      passwordHash: null,
      onboarded: false,
    })
  })
})
