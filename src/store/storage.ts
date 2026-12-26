import { createJSONStorage, type StateStorage } from "zustand/middleware"

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

let persistenceSuspended = false

/**
 * Disables persisted-store writes until `resumePersistence` is called.
 * Used while resetting site data so unload/pagehide handlers cannot
 * repopulate storage before the page reloads.
 */
export function suspendPersistence() {
  persistenceSuspended = true
}

/** Re-enables persisted-store writes after a suspended reset fails. */
export function resumePersistence() {
  persistenceSuspended = false
}

const browserStorage: StateStorage = {
  getItem: (name) =>
    typeof window === "undefined"
      ? memoryStorage.getItem(name)
      : window.localStorage.getItem(name),
  setItem: (name, value) => {
    if (persistenceSuspended) return
    if (typeof window === "undefined") {
      memoryStorage.setItem(name, value)
      return
    }
    window.localStorage.setItem(name, value)
  },
  removeItem: (name) => {
    if (persistenceSuspended) return
    if (typeof window === "undefined") {
      memoryStorage.removeItem(name)
      return
    }
    window.localStorage.removeItem(name)
  },
}

/**
 * Returns a JSON storage adapter backed by `localStorage`.
 * Falls back to a no-op memory storage during SSR/tests where `window` is absent.
 */
export function createPersistStorage<S>() {
  return createJSONStorage<S>(() => browserStorage)
}
