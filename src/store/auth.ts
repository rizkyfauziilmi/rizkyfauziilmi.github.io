import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  AuthError,
  INCORRECT_PASSWORD_MESSAGE,
  PASSWORD_NOT_SET_MESSAGE,
  verifyAuthProof,
  type AuthProof,
} from "@/lib/session/auth"
import {
  changePasswordSchema,
  getZodErrorMessage,
  hashPassword,
  isPasswordHash,
  NEW_PASSWORD_REQUIRED_MESSAGE,
  newPasswordSchema,
  normalizePasswordHash,
} from "@/lib/session/password"
import { useSettingsStore } from "@/store/settings"
import { createPersistStorage } from "@/store/storage"

/** User-facing error when onboarding tries to set a second password. */
export const PASSWORD_ALREADY_SET_MESSAGE = "Password is already set."
/** User-facing error when completing onboarding before setting a password. */
export const ONBOARDING_PASSWORD_MISSING_MESSAGE = "Set a password first."

type AuthStore = {
  passwordHash: string | null
  onboarded: boolean
  setInitialPassword: (password: string) => Promise<void>
  completeOnboarding: () => void
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>
  verifyProof: (proof: AuthProof) => Promise<void>
}

type PersistedAuth = Pick<AuthStore, "passwordHash" | "onboarded">

/**
 * Persists the lock-screen password hash and first-visit onboarding status.
 * Only onboarding may create the first password; later changes must verify the
 * current password inside the action.
 */
export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      passwordHash: null,
      onboarded: false,
      setInitialPassword: async (password) => {
        if (get().passwordHash !== null) {
          throw new Error(PASSWORD_ALREADY_SET_MESSAGE)
        }
        const parsed = newPasswordSchema.safeParse(password)
        if (!parsed.success) {
          throw new Error(
            getZodErrorMessage(parsed.error, NEW_PASSWORD_REQUIRED_MESSAGE)
          )
        }
        const passwordHash = await hashPassword(parsed.data)
        if (get().passwordHash !== null) {
          throw new Error(PASSWORD_ALREADY_SET_MESSAGE)
        }
        set({ passwordHash, onboarded: false })
      },
      completeOnboarding: () => {
        if (!get().passwordHash) {
          throw new Error(ONBOARDING_PASSWORD_MISSING_MESSAGE)
        }
        set({ onboarded: true })
      },
      changePassword: async (oldPassword, newPassword) => {
        const parsed = changePasswordSchema.safeParse({
          oldPassword,
          newPassword,
        })
        if (!parsed.success) {
          throw new Error(
            getZodErrorMessage(parsed.error, NEW_PASSWORD_REQUIRED_MESSAGE)
          )
        }
        const currentHash = get().passwordHash
        if (!currentHash) {
          throw new Error(PASSWORD_NOT_SET_MESSAGE)
        }
        const valid = await isPasswordHash(parsed.data.oldPassword, currentHash)
        if (!valid) {
          throw new AuthError("invalid-password", INCORRECT_PASSWORD_MESSAGE)
        }
        const passwordHash = await hashPassword(parsed.data.newPassword)
        set({ passwordHash })
      },
      verifyProof: async (proof) => {
        const { fingerprintEnabled, fingerprintCredentialId } =
          useSettingsStore.getState()
        await verifyAuthProof(proof, {
          passwordHash: get().passwordHash,
          fingerprintCredentialId: fingerprintEnabled
            ? fingerprintCredentialId
            : null,
        })
      },
    }),
    {
      name: "auth",
      storage: createPersistStorage<PersistedAuth>(),
      partialize: ({ passwordHash, onboarded }): PersistedAuth => ({
        passwordHash,
        onboarded,
      }),
      merge: (persistedState, currentState): AuthStore => {
        const persisted =
          typeof persistedState === "object" && persistedState !== null
            ? (persistedState as Partial<Record<keyof PersistedAuth, unknown>>)
            : {}
        const passwordHash = normalizePasswordHash(persisted.passwordHash)
        return {
          ...currentState,
          passwordHash,
          onboarded: passwordHash !== null && persisted.onboarded === true,
        }
      },
    }
  )
)
