import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  DEFAULT_DOCK_ORDER,
  moveDockApp,
  normalizeDockOrder,
} from "@/lib/window/dock-order"
import type { AppId } from "@/lib/window/apps"
import { createPersistStorage } from "@/store/storage"

type DockStore = {
  order: AppId[]
  setOrder: (order: AppId[]) => void
  moveApp: (appId: AppId, toIndex: number) => void
  resetOrder: () => void
}

type PersistedDock = Pick<DockStore, "order">

const defaultOrder = () => normalizeDockOrder(DEFAULT_DOCK_ORDER)

/**
 * Persists the user's dock app order as a device preference. Orders are
 * normalized against the current dock catalog on rehydration so removed apps
 * disappear and newly added apps are appended automatically.
 */
export const useDockStore = create<DockStore>()(
  persist(
    (set) => ({
      order: defaultOrder(),
      setOrder: (order) => set({ order: normalizeDockOrder(order) }),
      moveApp: (appId, toIndex) =>
        set((state) => {
          const order = moveDockApp(state.order, appId, toIndex)
          return order === state.order ? state : { order }
        }),
      resetOrder: () => set({ order: defaultOrder() }),
    }),
    {
      name: "dock",
      storage: createPersistStorage<PersistedDock>(),
      partialize: ({ order }) => ({ order }),
      merge: (persisted, current) => ({
        ...current,
        order: normalizeDockOrder(
          (persisted as Partial<PersistedDock> | undefined)?.order
        ),
      }),
    }
  )
)
