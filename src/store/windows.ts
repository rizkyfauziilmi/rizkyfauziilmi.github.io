import { create } from "zustand"
import { persist } from "zustand/middleware"

import { findFile } from "@/lib/filesystem/filesystem"
import { getAppDefinition, type AppId } from "@/lib/window/apps"
import {
  clampMoveRect,
  clampRect,
  snapRect,
  spawnRect,
  type Bounds,
  type Rect,
  type ResizeDirection,
  type SnapTarget,
  type SnapZone,
} from "@/lib/window/window-geometry"
import { resizeSnappedWindows } from "@/lib/window/window-layout"
import { useBrowserStore } from "@/store/browser"
import { useDockStore } from "@/store/dock"
import { useEditorStore } from "@/store/editor"
import { useFinderStore } from "@/store/finder"
import { useLibraryStore } from "@/store/library"
import { useMusicStore } from "@/store/music"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { createPersistStorage } from "@/store/storage"
import { useTerminalStore } from "@/store/terminal"
import { useViewerStore } from "@/store/viewer"

/**
 * Window geometry and lifecycle metadata.
 * `restore` stores the floating rectangle to return to after maximize/unsnap.
 */
export type AppWindow = Rect & {
  id: string
  appId: AppId
  title: string
  restore: Rect | null
  minimized: boolean
  maximized: boolean
  snapped: SnapZone | null
  zIndex: number
}

/** Transient snap indicator shown while dragging a window near an edge. */
export type SnapPreview = {
  id: string
  zone: SnapTarget
}

type Interaction = {
  id: string
  cursor: string
}

type WindowStore = {
  windows: Record<string, AppWindow>
  focusedId: string | null
  topZ: number
  bounds: Bounds
  interaction: Interaction | null
  snapPreview: SnapPreview | null
  openWindow: (appId: AppId) => void
  openFileWindow: (path: string) => void
  openFinderWindow: (path: string) => void
  openOrFocusApp: (appId: AppId) => void
  closeWindow: (id: string) => void
  closeAllWindows: () => void
  minimizeWindow: (id: string) => void
  toggleMinimize: (id: string) => void
  toggleMaximize: (id: string, restoreRect?: Rect) => void
  snapWindow: (id: string, zone: SnapZone) => void
  unsnapWindow: (id: string, restoreRect?: Rect) => void
  setSnapPreview: (preview: SnapPreview | null) => void
  focusWindow: (id: string) => void
  moveWindow: (id: string, x: number, y: number) => void
  resizeWindow: (id: string, rect: Rect, direction?: ResizeDirection) => void
  toggleAppMinimize: (appId: AppId) => void
  quitApp: (appId: AppId) => void
  setBounds: (bounds: Bounds) => void
  beginInteraction: (id: string, cursor: string) => void
  endInteraction: (id: string) => void
  resetWindows: () => void
}

type PersistedWindows = Pick<
  WindowStore,
  "windows" | "focusedId" | "topZ" | "bounds"
>

const INITIAL_BOUNDS: Bounds = { left: 0, top: 0, width: 1280, height: 720 }

/**
 * When the dock auto-hides it overlays the desktop, so windows may overhang the
 * bottom edge like other edges. When auto-hide is off the dock reserves layout
 * space and windows must stay entirely above the work-area bottom edge.
 */
function clampMovedRect(rect: Rect, bounds: Bounds) {
  return clampMoveRect(rect, bounds, {
    containBottom: !useDockStore.getState().autoHide,
  })
}

function createWindowId(windows: Record<string, AppWindow>) {
  const maxId = Object.values(windows).reduce((max, win) => {
    const match = /^window-(\d+)$/.exec(win.id)
    return match ? Math.max(max, Number(match[1])) : max
  }, 0)
  return `window-${maxId + 1}`
}

function nextVisibleId(windows: Record<string, AppWindow>) {
  const visible = Object.values(windows).filter((win) => !win.minimized)
  visible.sort((a, b) => b.zIndex - a.zIndex)
  return visible[0]?.id ?? null
}

const SNAP_ZONES: SnapZone[] = [
  "left",
  "right",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function isRect(value: unknown): value is Rect {
  if (!isRecord(value)) return false
  return (
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.width) &&
    value.width > 0 &&
    isFiniteNumber(value.height) &&
    value.height > 0
  )
}

function isSnapZone(value: unknown): value is SnapZone {
  return typeof value === "string" && SNAP_ZONES.includes(value as SnapZone)
}

function normalizeBounds(value: unknown): Bounds {
  if (!isRecord(value)) return INITIAL_BOUNDS
  const { left, top, width, height } = value
  if (
    !isFiniteNumber(left) ||
    !isFiniteNumber(top) ||
    !isFiniteNumber(width) ||
    width <= 0 ||
    !isFiniteNumber(height) ||
    height <= 0
  ) {
    return INITIAL_BOUNDS
  }
  return { left, top, width, height }
}

function normalizeWindow(
  key: string,
  value: unknown,
  bounds: Bounds
): AppWindow | null {
  if (!isRecord(value)) return null
  const { id, appId, title, restore, minimized, maximized, snapped, zIndex } =
    value
  if (typeof id !== "string" || id.length === 0 || id !== key) return null
  if (typeof appId !== "string") return null
  const app = getAppDefinition(appId as AppId)
  if (!app || !isRect(value)) return null
  const maximizedWindow = maximized === true
  const snappedZone = maximizedWindow
    ? null
    : isSnapZone(snapped)
      ? snapped
      : null
  const rect = maximizedWindow
    ? { x: 0, y: 0, width: bounds.width, height: bounds.height }
    : snappedZone
      ? snapRect(snappedZone, bounds)
      : clampRect(value, bounds)
  return {
    id,
    appId: app.id,
    title: typeof title === "string" ? title : app.label,
    ...rect,
    restore: isRect(restore) ? clampRect(restore, bounds) : null,
    minimized: minimized === true,
    maximized: maximizedWindow,
    snapped: snappedZone,
    zIndex: isFiniteNumber(zIndex) && zIndex >= 0 ? zIndex : 0,
  }
}

function normalizePersistedWindowsState(
  persistedState: unknown
): PersistedWindows {
  const persisted = isRecord(persistedState) ? persistedState : {}
  const bounds = normalizeBounds(persisted.bounds)
  const entries: Array<[string, AppWindow]> = []
  if (isRecord(persisted.windows)) {
    for (const [key, value] of Object.entries(persisted.windows)) {
      const win = normalizeWindow(key, value, bounds)
      if (win) entries.push([key, win])
    }
  }
  const windows = Object.fromEntries(entries) as Record<string, AppWindow>
  const topZ = Object.values(windows).reduce(
    (max, win) => Math.max(max, win.zIndex),
    0
  )
  const focused =
    typeof persisted.focusedId === "string"
      ? windows[persisted.focusedId]
      : undefined
  return {
    windows,
    focusedId:
      focused && !focused.minimized ? focused.id : nextVisibleId(windows),
    topZ,
    bounds,
  }
}

function focusPatch(
  windows: Record<string, AppWindow>,
  topZ: number,
  id: string
) {
  const target = windows[id]
  if (!target || target.minimized) return null
  const zIndex = topZ + 1
  return {
    windows: { ...windows, [id]: { ...target, zIndex } },
    focusedId: id,
    topZ: zIndex,
  }
}

function focusExistingPatch(
  state: Pick<WindowStore, "windows" | "focusedId" | "topZ">,
  target: AppWindow
) {
  if (!target.minimized && state.focusedId === target.id) return null
  const windows = target.minimized
    ? {
        ...state.windows,
        [target.id]: { ...target, minimized: false },
      }
    : state.windows
  return focusPatch(windows, state.topZ, target.id)
}

/**
 * Manages window layout, focus order, snapping, and resizing.
 * Persists window state/layout but not interactions or snap previews. Closing
 * windows, quitting apps, and resetting also clean up browser/terminal/editor/
 * finder/library/viewer state.
 */
export const useWindowStore = create<WindowStore>()(
  persist(
    (set, get) => ({
      windows: {},
      focusedId: null,
      topZ: 0,
      bounds: INITIAL_BOUNDS,
      interaction: null,
      snapPreview: null,

      openWindow: (appId) => {
        const app = getAppDefinition(appId)
        if (!app) return
        if (appId === "music") useMusicStore.getState().activate()
        if (app.instanceMode === "single") {
          const state = get()
          const existing = Object.values(state.windows)
            .filter((win) => win.appId === appId)
            .sort((a, b) => b.zIndex - a.zIndex)[0]
          if (existing) {
            const patch = focusExistingPatch(state, existing)
            if (patch) set(patch)
            return
          }
        }
        let openedId: string | null = null
        set((state) => {
          const id = createWindowId(state.windows)
          openedId = id
          const rect = spawnRect(
            state.bounds,
            Object.keys(state.windows).length
          )
          const zIndex = state.topZ + 1
          const win: AppWindow = {
            id,
            appId,
            title: app.label,
            ...rect,
            restore: null,
            minimized: false,
            maximized: false,
            snapped: null,
            zIndex,
          }
          return {
            windows: { ...state.windows, [id]: win },
            focusedId: id,
            topZ: zIndex,
          }
        })
        if (openedId && appId === "browser") {
          useBrowserStore.getState().ensureSession(openedId)
        }
        if (openedId && appId === "code") {
          useEditorStore.getState().ensureSession(openedId)
        }
        if (openedId && appId === "finder") {
          useFinderStore.getState().ensureSession(openedId)
        }
        if (openedId && appId === "library") {
          useLibraryStore.getState().ensureSession(openedId)
        }
        if (openedId && appId === "viewer") {
          useViewerStore.getState().ensureSession(openedId)
        }
      },

      openFileWindow: (path) => {
        const file = findFile(path)
        let openedId: string | null = null
        set((state) => {
          const id = createWindowId(state.windows)
          openedId = id
          const rect = spawnRect(
            state.bounds,
            Object.keys(state.windows).length
          )
          const zIndex = state.topZ + 1
          const win: AppWindow = {
            id,
            appId: "viewer",
            title: file?.name ?? "Viewer",
            ...rect,
            restore: null,
            minimized: false,
            maximized: false,
            snapped: null,
            zIndex,
          }
          return {
            windows: { ...state.windows, [id]: win },
            focusedId: id,
            topZ: zIndex,
          }
        })
        if (openedId) useViewerStore.getState().setFile(openedId, path)
      },

      openFinderWindow: (path) => {
        get().openWindow("finder")
        const id = get().focusedId
        if (id) useFinderStore.getState().navigate(id, path)
      },

      openOrFocusApp: (appId) => {
        if (appId === "music") useMusicStore.getState().activate()
        const state = get()
        const appWindows = Object.values(state.windows)
          .filter((win) => win.appId === appId)
          .sort((a, b) => b.zIndex - a.zIndex)
        if (appWindows.length === 0) {
          state.openWindow(appId)
          return
        }
        const patch = focusExistingPatch(state, appWindows[0])
        if (patch) set(patch)
      },

      closeWindow: (id) =>
        set((state) => {
          if (!state.windows[id]) return state
          useTerminalStore.getState().removeSessions([id])
          useBrowserStore.getState().removeSessions([id])
          useEditorStore.getState().removeSessions([id])
          useFinderStore.getState().removeSessions([id])
          useLibraryStore.getState().removeSessions([id])
          useViewerStore.getState().removeSessions([id])
          const windows = { ...state.windows }
          delete windows[id]
          return {
            windows,
            focusedId:
              state.focusedId === id ? nextVisibleId(windows) : state.focusedId,
          }
        }),

      closeAllWindows: () => {
        const state = get()
        const ids = Object.keys(state.windows)
        if (ids.length === 0) return
        useTerminalStore.getState().removeSessions(ids)
        useBrowserStore.getState().removeSessions(ids)
        useEditorStore.getState().removeSessions(ids)
        useFinderStore.getState().removeSessions(ids)
        useLibraryStore.getState().removeSessions(ids)
        useViewerStore.getState().removeSessions(ids)
        set({
          windows: {},
          focusedId: null,
          topZ: 0,
          interaction: null,
          snapPreview: null,
        })
      },

      minimizeWindow: (id) =>
        set((state) => {
          const target = state.windows[id]
          if (!target || target.minimized) return state
          const windows = {
            ...state.windows,
            [id]: { ...target, minimized: true },
          }
          return {
            windows,
            focusedId:
              state.focusedId === id ? nextVisibleId(windows) : state.focusedId,
          }
        }),

      toggleMinimize: (id) => {
        const state = get()
        const target = state.windows[id]
        if (!target) return
        if (!target.minimized) {
          state.minimizeWindow(id)
          return
        }
        const windows = {
          ...state.windows,
          [id]: { ...target, minimized: false },
        }
        set(focusPatch(windows, state.topZ, id) ?? state)
      },

      toggleMaximize: (id, restoreRect) =>
        set((state) => {
          const target = state.windows[id]
          if (!target || target.minimized) return state
          const zIndex = state.topZ + 1
          if (target.maximized) {
            const restored = clampMovedRect(
              restoreRect ??
                target.restore ?? {
                  x: target.x,
                  y: target.y,
                  width: target.width,
                  height: target.height,
                },
              state.bounds
            )
            return {
              windows: {
                ...state.windows,
                [id]: {
                  ...target,
                  ...restored,
                  restore: null,
                  maximized: false,
                  snapped: null,
                  zIndex,
                },
              },
              focusedId: id,
              topZ: zIndex,
            }
          }
          const restore = clampMovedRect(
            {
              x: target.x,
              y: target.y,
              width: target.width,
              height: target.height,
            },
            state.bounds
          )
          return {
            windows: {
              ...state.windows,
              [id]: {
                ...target,
                x: 0,
                y: 0,
                width: state.bounds.width,
                height: state.bounds.height,
                restore,
                maximized: true,
                snapped: null,
                zIndex,
              },
            },
            focusedId: id,
            topZ: zIndex,
          }
        }),

      snapWindow: (id, zone) =>
        set((state) => {
          const target = state.windows[id]
          if (!target || target.minimized || target.maximized) return state
          const zIndex = state.topZ + 1
          const restore =
            target.snapped === null
              ? clampMovedRect(
                  {
                    x: target.x,
                    y: target.y,
                    width: target.width,
                    height: target.height,
                  },
                  state.bounds
                )
              : target.restore
          return {
            windows: {
              ...state.windows,
              [id]: {
                ...target,
                ...snapRect(zone, state.bounds),
                restore,
                snapped: zone,
                zIndex,
              },
            },
            focusedId: id,
            topZ: zIndex,
          }
        }),

      unsnapWindow: (id, restoreRect) =>
        set((state) => {
          const target = state.windows[id]
          if (!target || !target.snapped) return state
          const zIndex = state.topZ + 1
          const restored = clampMovedRect(
            restoreRect ??
              target.restore ?? {
                x: target.x,
                y: target.y,
                width: target.width,
                height: target.height,
              },
            state.bounds
          )
          return {
            windows: {
              ...state.windows,
              [id]: {
                ...target,
                ...restored,
                restore: null,
                maximized: false,
                snapped: null,
                zIndex,
              },
            },
            focusedId: id,
            topZ: zIndex,
          }
        }),

      setSnapPreview: (preview) =>
        set((state) => {
          if (
            state.snapPreview?.id === preview?.id &&
            state.snapPreview?.zone === preview?.zone
          ) {
            return state
          }
          return { snapPreview: preview }
        }),

      focusWindow: (id) => {
        const state = get()
        const target = state.windows[id]
        if (!target || target.minimized || state.focusedId === id) return
        set(focusPatch(state.windows, state.topZ, id) ?? state)
      },

      moveWindow: (id, x, y) =>
        set((state) => {
          const target = state.windows[id]
          if (!target || target.minimized || target.maximized) return state
          const next = clampMovedRect(
            { x, y, width: target.width, height: target.height },
            state.bounds
          )
          if (
            next.x === target.x &&
            next.y === target.y &&
            next.width === target.width &&
            next.height === target.height
          ) {
            return state
          }
          return {
            windows: { ...state.windows, [id]: { ...target, ...next } },
          }
        }),

      resizeWindow: (id, rect, direction) =>
        set((state) => {
          const target = state.windows[id]
          if (!target || target.minimized || target.maximized) return state
          let next = clampMovedRect(rect, state.bounds)
          if (!direction || !target.snapped) {
            if (
              next.x === target.x &&
              next.y === target.y &&
              next.width === target.width &&
              next.height === target.height
            ) {
              return state
            }
            return {
              windows: {
                ...state.windows,
                [id]: { ...target, ...next, snapped: null, restore: null },
              },
            }
          }

          const result = resizeSnappedWindows(
            target,
            next,
            direction,
            state.windows
          )
          next = result.rect
          const neighborIds = Object.keys(result.updates)
          if (
            next.x === target.x &&
            next.y === target.y &&
            next.width === target.width &&
            next.height === target.height
          ) {
            return state
          }

          const windows = { ...state.windows }
          for (const neighborId of neighborIds) {
            windows[neighborId] = {
              ...windows[neighborId],
              ...result.updates[neighborId],
            }
          }
          windows[id] =
            neighborIds.length > 0
              ? { ...target, ...next }
              : { ...target, ...next, snapped: null, restore: null }
          return { windows }
        }),

      toggleAppMinimize: (appId) => {
        const state = get()
        const appWindows = Object.values(state.windows).filter(
          (win) => win.appId === appId
        )
        if (appWindows.length === 0) {
          state.openWindow(appId)
          return
        }
        if (appWindows.every((win) => win.minimized)) {
          const restored = { ...state.windows }
          for (const win of appWindows) {
            restored[win.id] = { ...win, minimized: false }
          }
          const top = appWindows.reduce((a, b) => (a.zIndex > b.zIndex ? a : b))
          set(focusPatch(restored, state.topZ, top.id) ?? state)
          return
        }
        const minimizedIds = new Set(appWindows.map((win) => win.id))
        const windows = { ...state.windows }
        for (const win of appWindows) {
          windows[win.id] = { ...win, minimized: true }
        }
        set({
          windows,
          focusedId:
            state.focusedId && minimizedIds.has(state.focusedId)
              ? nextVisibleId(windows)
              : state.focusedId,
        })
      },

      quitApp: (appId) =>
        set((state) => {
          const remaining = Object.entries(state.windows).filter(
            ([, win]) => win.appId !== appId
          )
          if (remaining.length === Object.keys(state.windows).length) {
            // Music playback is global and may outlive its windows.
            if (appId === "music") {
              useMusicPlaybackStore.getState().stopAndReset()
            }
            return state
          }
          const removedIds = Object.entries(state.windows)
            .filter(([, win]) => win.appId === appId)
            .map(([id]) => id)
          // App-scoped sessions must be dropped with their windows.
          useTerminalStore.getState().removeSessions(removedIds)
          useBrowserStore.getState().removeSessions(removedIds)
          useEditorStore.getState().removeSessions(removedIds)
          useFinderStore.getState().removeSessions(removedIds)
          useLibraryStore.getState().removeSessions(removedIds)
          useViewerStore.getState().removeSessions(removedIds)
          if (appId === "music") {
            useMusicPlaybackStore.getState().stopAndReset()
          }
          const windows = Object.fromEntries(remaining) as Record<
            string,
            AppWindow
          >
          const focused = state.focusedId ? windows[state.focusedId] : undefined
          return {
            windows,
            focusedId:
              focused && !focused.minimized
                ? state.focusedId
                : nextVisibleId(windows),
          }
        }),

      setBounds: (bounds) =>
        set((state) => {
          if (bounds.width <= 0 || bounds.height <= 0) return state
          if (
            bounds.left === state.bounds.left &&
            bounds.top === state.bounds.top &&
            bounds.width === state.bounds.width &&
            bounds.height === state.bounds.height
          ) {
            return state
          }
          const windows = { ...state.windows }
          // Recompute maximized/snapped geometry against the new desktop size.
          for (const [id, win] of Object.entries(state.windows)) {
            if (win.maximized) {
              windows[id] = {
                ...win,
                x: 0,
                y: 0,
                width: bounds.width,
                height: bounds.height,
                restore: win.restore ? clampRect(win.restore, bounds) : null,
              }
            } else if (win.snapped) {
              windows[id] = {
                ...win,
                ...snapRect(win.snapped, bounds),
                restore: win.restore ? clampRect(win.restore, bounds) : null,
              }
            } else {
              windows[id] = {
                ...win,
                ...clampRect(win, bounds),
                restore: win.restore ? clampRect(win.restore, bounds) : null,
              }
            }
          }
          return { bounds, windows }
        }),

      beginInteraction: (id, cursor) => set({ interaction: { id, cursor } }),

      endInteraction: (id) =>
        set((state) => {
          if (state.interaction?.id !== id) return state
          return {
            interaction: null,
            snapPreview:
              state.snapPreview?.id === id ? null : state.snapPreview,
          }
        }),

      resetWindows: () => {
        useTerminalStore.getState().reset()
        useBrowserStore.getState().reset()
        useEditorStore.getState().reset()
        useFinderStore.getState().reset()
        useLibraryStore.getState().reset()
        useViewerStore.getState().reset()
        useMusicPlaybackStore.getState().stopAndReset()
        set({
          windows: {},
          focusedId: null,
          topZ: 0,
          interaction: null,
          snapPreview: null,
        })
      },
    }),
    {
      name: "windows",
      storage: createPersistStorage<PersistedWindows>(),
      version: 1,
      // Interaction and snap preview are transient UI state.
      partialize: ({ windows, focusedId, topZ, bounds }): PersistedWindows => ({
        windows,
        focusedId,
        topZ,
        bounds,
      }),
      migrate: (persistedState) =>
        normalizePersistedWindowsState(persistedState),
      merge: (persistedState, currentState): WindowStore => ({
        ...currentState,
        ...normalizePersistedWindowsState(persistedState),
      }),
    }
  )
)
