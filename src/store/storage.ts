import { createJSONStorage, type StateStorage } from "zustand/middleware"

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

/**
 * Returns a JSON storage adapter backed by `localStorage`.
 * Falls back to a no-op memory storage during SSR/tests where `window` is absent.
 */
export function createPersistStorage<S>() {
  return createJSONStorage<S>(() =>
    typeof window === "undefined" ? memoryStorage : window.localStorage
  )
}
