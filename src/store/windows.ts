import { create } from "zustand"

import { APPS, type AppId } from "@/components/dashboard/apps"
import {
  MIN_HEIGHT,
  MIN_WIDTH,
  SNAP_GAP,
  clampMoveRect,
  clampRect,
  snapRect,
  spawnRect,
  type Bounds,
  type Rect,
  type ResizeDirection,
  type SnapTarget,
  type SnapZone,
} from "@/lib/window-geometry"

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
  closeWindow: (id: string) => void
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
}

const INITIAL_BOUNDS: Bounds = { left: 0, top: 0, width: 1280, height: 720 }

let nextWindowId = 0

function nextVisibleId(windows: Record<string, AppWindow>) {
  const visible = Object.values(windows).filter((win) => !win.minimized)
  visible.sort((a, b) => b.zIndex - a.zIndex)
  return visible[0]?.id ?? null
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

export const useWindowStore = create<WindowStore>()((set, get) => ({
  windows: {},
  focusedId: null,
  topZ: 0,
  bounds: INITIAL_BOUNDS,
  interaction: null,
  snapPreview: null,

  openWindow: (appId) => {
    const app = APPS.find((candidate) => candidate.id === appId)
    if (!app) return
    set((state) => {
      const id = `window-${++nextWindowId}`
      const rect = spawnRect(state.bounds, Object.keys(state.windows).length)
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
  },

  closeWindow: (id) =>
    set((state) => {
      if (!state.windows[id]) return state
      const windows = { ...state.windows }
      delete windows[id]
      return {
        windows,
        focusedId:
          state.focusedId === id ? nextVisibleId(windows) : state.focusedId,
      }
    }),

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
        const restored = clampMoveRect(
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
      const restore = clampMoveRect(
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
          ? clampMoveRect(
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
      const restored = clampMoveRect(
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
      const next = clampMoveRect(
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
      let next = clampMoveRect(rect, state.bounds)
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

      const oldLeft = target.x
      const oldRight = target.x + target.width
      const oldTop = target.y
      const oldBottom = target.y + target.height
      const others = Object.entries(state.windows).filter(
        ([otherId, win]) =>
          otherId !== id && win.snapped !== null && !win.minimized
      )
      const near = (a: number, b: number) => Math.abs(a - b) < 1

      // Across: neighbor sharing the dragged edge across the gap.
      // Aligned: window on the same boundary line, which moves with the
      // boundary when that boundary has a neighbor across the gap.
      const rightAcross = direction.includes("e")
        ? others.filter(([, win]) => near(win.x, oldRight + SNAP_GAP))
        : []
      const rightAligned =
        rightAcross.length > 0
          ? others.filter(([, win]) => near(win.x + win.width, oldRight))
          : []
      const leftAcross = direction.includes("w")
        ? others.filter(([, win]) =>
            near(win.x + win.width, oldLeft - SNAP_GAP)
          )
        : []
      const leftAligned =
        leftAcross.length > 0
          ? others.filter(([, win]) => near(win.x, oldLeft))
          : []
      const belowAcross = direction.includes("s")
        ? others.filter(([, win]) => near(win.y, oldBottom + SNAP_GAP))
        : []
      const belowAligned =
        belowAcross.length > 0
          ? others.filter(([, win]) => near(win.y + win.height, oldBottom))
          : []
      const aboveAcross = direction.includes("n")
        ? others.filter(([, win]) =>
            near(win.y + win.height, oldTop - SNAP_GAP)
          )
        : []
      const aboveAligned =
        aboveAcross.length > 0
          ? others.filter(([, win]) => near(win.y, oldTop))
          : []

      const minWidthDelta = (wins: [string, AppWindow][]) =>
        Math.min(...wins.map(([, win]) => Math.max(0, win.width - MIN_WIDTH)))
      const minHeightDelta = (wins: [string, AppWindow][]) =>
        Math.min(...wins.map(([, win]) => Math.max(0, win.height - MIN_HEIGHT)))

      const deltas = { e: 0, w: 0, s: 0, n: 0 }
      if (direction.includes("e")) {
        let delta = next.x + next.width - oldRight
        if (delta > 0 && rightAcross.length > 0) {
          delta = Math.min(delta, minWidthDelta(rightAcross))
        } else if (delta < 0 && rightAligned.length > 0) {
          delta = Math.max(delta, -minWidthDelta(rightAligned))
        }
        if (delta !== next.x + next.width - oldRight) {
          next = {
            ...next,
            width: Math.max(0, oldRight + delta - next.x),
          }
        }
        deltas.e = delta
      }
      if (direction.includes("w")) {
        let delta = next.x - oldLeft
        if (delta < 0 && leftAcross.length > 0) {
          delta = Math.max(delta, -minWidthDelta(leftAcross))
        } else if (delta > 0 && leftAligned.length > 0) {
          delta = Math.min(delta, minWidthDelta(leftAligned))
        }
        if (delta !== next.x - oldLeft) {
          const newX = oldLeft + delta
          next = { ...next, x: newX, width: Math.max(0, oldRight - newX) }
        }
        deltas.w = delta
      }
      if (direction.includes("s")) {
        let delta = next.y + next.height - oldBottom
        if (delta > 0 && belowAcross.length > 0) {
          delta = Math.min(delta, minHeightDelta(belowAcross))
        } else if (delta < 0 && belowAligned.length > 0) {
          delta = Math.max(delta, -minHeightDelta(belowAligned))
        }
        if (delta !== next.y + next.height - oldBottom) {
          next = {
            ...next,
            height: Math.max(0, oldBottom + delta - next.y),
          }
        }
        deltas.s = delta
      }
      if (direction.includes("n")) {
        let delta = next.y - oldTop
        if (delta < 0 && aboveAcross.length > 0) {
          delta = Math.max(delta, -minHeightDelta(aboveAcross))
        } else if (delta > 0 && aboveAligned.length > 0) {
          delta = Math.min(delta, minHeightDelta(aboveAligned))
        }
        if (delta !== next.y - oldTop) {
          const newY = oldTop + delta
          next = { ...next, y: newY, height: Math.max(0, oldBottom - newY) }
        }
        deltas.n = delta
      }

      if (
        next.x === target.x &&
        next.y === target.y &&
        next.width === target.width &&
        next.height === target.height
      ) {
        return state
      }

      const windows = { ...state.windows }
      const affected = new Set<string>()
      if (deltas.e !== 0) {
        for (const [neighborId, win] of rightAcross) {
          affected.add(neighborId)
          windows[neighborId] = {
            ...win,
            x: win.x + deltas.e,
            width: win.width - deltas.e,
          }
        }
        for (const [neighborId, win] of rightAligned) {
          affected.add(neighborId)
          windows[neighborId] = { ...win, width: win.width + deltas.e }
        }
      }
      if (deltas.w !== 0) {
        for (const [neighborId, win] of leftAcross) {
          affected.add(neighborId)
          windows[neighborId] = { ...win, width: win.width + deltas.w }
        }
        for (const [neighborId, win] of leftAligned) {
          affected.add(neighborId)
          windows[neighborId] = {
            ...win,
            x: win.x + deltas.w,
            width: win.width - deltas.w,
          }
        }
      }
      if (deltas.s !== 0) {
        for (const [neighborId, win] of belowAcross) {
          affected.add(neighborId)
          windows[neighborId] = {
            ...win,
            y: win.y + deltas.s,
            height: win.height - deltas.s,
          }
        }
        for (const [neighborId, win] of belowAligned) {
          affected.add(neighborId)
          windows[neighborId] = { ...win, height: win.height + deltas.s }
        }
      }
      if (deltas.n !== 0) {
        for (const [neighborId, win] of aboveAcross) {
          affected.add(neighborId)
          windows[neighborId] = { ...win, height: win.height + deltas.n }
        }
        for (const [neighborId, win] of aboveAligned) {
          affected.add(neighborId)
          windows[neighborId] = {
            ...win,
            y: win.y + deltas.n,
            height: win.height - deltas.n,
          }
        }
      }

      windows[id] =
        affected.size > 0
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
      if (remaining.length === Object.keys(state.windows).length) return state
      const windows = Object.fromEntries(remaining) as Record<string, AppWindow>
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
        snapPreview: state.snapPreview?.id === id ? null : state.snapPreview,
      }
    }),
}))
