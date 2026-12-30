import { create } from "zustand"
import { persist } from "zustand/middleware"

import { getAppDefinition, isAppPinnable, type AppId } from "@/lib/window/apps"
import {
  DEFAULT_DOCK_ORDER,
  DEFAULT_UNPINNED_DOCK_ORDER,
  moveDockApp,
  normalizeDockOrder,
  normalizeUnpinnedDockOrder,
} from "@/lib/window/dock-order"
import {
  DEFAULT_DOCK_PREFERENCES,
  isDockIconSize,
  normalizeDockPreferences,
  type DockIconSize,
  type DockPreferences,
} from "@/lib/window/dock-preferences"
import { createPersistStorage } from "@/store/storage"

type DockStore = DockPreferences & {
  /** Pinned app ids in dock order. */
  order: AppId[]
  /** Every unpinned app id in order, including apps without open windows. */
  unpinnedOrder: AppId[]
  setOrder: (order: AppId[]) => void
  setDockLayout: (order: AppId[], unpinnedOrder: AppId[]) => void
  moveApp: (appId: AppId, toIndex: number) => void
  moveUnpinnedApp: (appId: AppId, toIndex: number) => void
  pinApp: (appId: AppId, toIndex?: number) => void
  unpinApp: (appId: AppId, toIndex?: number) => void
  resetOrder: () => void
  setAutoHide: (autoHide: boolean) => void
  setMagnification: (magnification: boolean) => void
  setIconSize: (iconSize: DockIconSize) => void
  resetPreferences: () => void
}

type PersistedDock = Pick<DockStore, "order" | "unpinnedOrder"> &
  Partial<DockPreferences>

const DOCK_STORE_VERSION = 3

const defaultOrder = () => normalizeDockOrder(DEFAULT_DOCK_ORDER)
const defaultUnpinnedOrder = () =>
  normalizeUnpinnedDockOrder(DEFAULT_UNPINNED_DOCK_ORDER, defaultOrder())

function sameOrder(a: AppId[], b: AppId[]) {
  return a.length === b.length && a.every((id, index) => id === b[index])
}

function persistedOrder(persisted: unknown) {
  return normalizeDockOrder(
    (persisted as Partial<PersistedDock> | undefined)?.order
  )
}

function persistedUnpinnedOrder(persisted: unknown, order: AppId[]) {
  return normalizeUnpinnedDockOrder(
    (persisted as Partial<PersistedDock> | undefined)?.unpinnedOrder,
    order
  )
}

/**
 * Persists the user's pinned and unpinned dock app orders as a device
 * preference. Both lists are normalized against the full app catalog so every
 * app stays in exactly one list while apps can still be pinned or unpinned.
 */
export const useDockStore = create<DockStore>()(
  persist(
    (set) => ({
      ...DEFAULT_DOCK_PREFERENCES,
      order: defaultOrder(),
      unpinnedOrder: defaultUnpinnedOrder(),
      setOrder: (order) =>
        set((state) => {
          const nextOrder = normalizeDockOrder(order)
          const nextUnpinned = normalizeUnpinnedDockOrder(
            state.unpinnedOrder,
            nextOrder
          )
          if (
            sameOrder(nextOrder, state.order) &&
            sameOrder(nextUnpinned, state.unpinnedOrder)
          ) {
            return state
          }
          return { order: nextOrder, unpinnedOrder: nextUnpinned }
        }),
      setDockLayout: (order, unpinnedOrder) =>
        set((state) => {
          const nextOrder = normalizeDockOrder(order)
          const nextUnpinned = normalizeUnpinnedDockOrder(
            unpinnedOrder,
            nextOrder
          )
          if (
            sameOrder(nextOrder, state.order) &&
            sameOrder(nextUnpinned, state.unpinnedOrder)
          ) {
            return state
          }
          return { order: nextOrder, unpinnedOrder: nextUnpinned }
        }),
      moveApp: (appId, toIndex) =>
        set((state) => {
          if (!state.order.includes(appId)) return state
          const order = moveDockApp(state.order, appId, toIndex)
          return order === state.order ? state : { order }
        }),
      moveUnpinnedApp: (appId, toIndex) =>
        set((state) => {
          if (!state.unpinnedOrder.includes(appId)) return state
          const unpinnedOrder = moveDockApp(state.unpinnedOrder, appId, toIndex)
          return unpinnedOrder === state.unpinnedOrder
            ? state
            : { unpinnedOrder }
        }),
      pinApp: (appId, toIndex) =>
        set((state) => {
          if (
            !getAppDefinition(appId) ||
            !isAppPinnable(appId) ||
            state.order.includes(appId)
          ) {
            return state
          }
          const nextOrder = [...state.order]
          const target = Math.max(
            0,
            Math.min(
              nextOrder.length,
              toIndex === undefined || !Number.isFinite(toIndex)
                ? nextOrder.length
                : Math.trunc(toIndex)
            )
          )
          nextOrder.splice(target, 0, appId)
          const order = normalizeDockOrder(nextOrder)
          const unpinnedOrder = normalizeUnpinnedDockOrder(
            state.unpinnedOrder.filter((id) => id !== appId),
            order
          )
          return { order, unpinnedOrder }
        }),
      unpinApp: (appId, toIndex = 0) =>
        set((state) => {
          if (!state.order.includes(appId)) return state
          const order = state.order.filter((id) => id !== appId)
          const nextUnpinned = state.unpinnedOrder.filter((id) => id !== appId)
          const target = Math.max(
            0,
            Math.min(
              nextUnpinned.length,
              Number.isFinite(toIndex) ? Math.trunc(toIndex) : 0
            )
          )
          nextUnpinned.splice(target, 0, appId)
          const unpinnedOrder = normalizeUnpinnedDockOrder(nextUnpinned, order)
          return { order, unpinnedOrder }
        }),
      resetOrder: () =>
        set({ order: defaultOrder(), unpinnedOrder: defaultUnpinnedOrder() }),
      setAutoHide: (autoHide) =>
        set((state) => (state.autoHide === autoHide ? state : { autoHide })),
      setMagnification: (magnification) =>
        set((state) =>
          state.magnification === magnification ? state : { magnification }
        ),
      setIconSize: (iconSize) => {
        if (!isDockIconSize(iconSize)) return
        set((state) => (state.iconSize === iconSize ? state : { iconSize }))
      },
      resetPreferences: () =>
        set((state) =>
          state.autoHide === DEFAULT_DOCK_PREFERENCES.autoHide &&
          state.magnification === DEFAULT_DOCK_PREFERENCES.magnification &&
          state.iconSize === DEFAULT_DOCK_PREFERENCES.iconSize
            ? state
            : { ...DEFAULT_DOCK_PREFERENCES }
        ),
    }),
    {
      name: "dock",
      version: DOCK_STORE_VERSION,
      storage: createPersistStorage<PersistedDock>(),
      partialize: ({
        order,
        unpinnedOrder,
        autoHide,
        magnification,
        iconSize,
      }) => ({
        order,
        unpinnedOrder,
        autoHide,
        magnification,
        iconSize,
      }),
      migrate: (persisted, version) => {
        const raw = persisted as Partial<PersistedDock> | undefined
        let order = persistedOrder(persisted)
        if (version < 1) {
          order = order.filter(
            (appId) => getAppDefinition(appId)?.pinToDock === true
          )
        }
        const unpinnedSource = version < 2 ? raw?.order : raw?.unpinnedOrder
        return {
          order,
          unpinnedOrder: normalizeUnpinnedDockOrder(unpinnedSource, order),
          ...(version < 3
            ? DEFAULT_DOCK_PREFERENCES
            : normalizeDockPreferences(raw)),
        }
      },
      merge: (persisted, current) => {
        const order = persistedOrder(persisted)
        return {
          ...current,
          ...normalizeDockPreferences(persisted),
          order,
          unpinnedOrder: persistedUnpinnedOrder(persisted, order),
        }
      },
    }
  )
)
