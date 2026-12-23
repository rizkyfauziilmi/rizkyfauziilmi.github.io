import { createJSONStorage, type StateStorage } from "zustand/middleware"

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

export function createPersistStorage<S>() {
  return createJSONStorage<S>(() =>
    typeof window === "undefined" ? memoryStorage : window.localStorage
  )
}
