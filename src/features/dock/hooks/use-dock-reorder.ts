import * as React from "react"

import { getAppDefinition, isAppPinnable, type AppId } from "@/lib/window/apps"
import {
  getOrderedDockApps,
  isDefaultDockLayout,
  moveDockApp,
} from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

type DockWindows = Record<string, { appId: AppId }>

/** Synthetic reorder value that keeps the pinned/unpinned boundary droppable. */
export const DOCK_SEPARATOR_VALUE = "__dock-separator__"

type DragSession = {
  appId: AppId
  pinnedSnapshot: AppId[]
  unpinnedSnapshot: AppId[]
  runningIds: AppId[]
  draftPinned: AppId[]
  draftUnpinned: AppId[]
  cancelled: boolean
}

function getRunningAppIds(windows: DockWindows): AppId[] {
  return Array.from(new Set(Object.values(windows).map((win) => win.appId)))
}

function sameOrder(a: AppId[], b: AppId[]) {
  return a.length === b.length && a.every((id, index) => id === b[index])
}

function getVisibleUnpinnedIds(
  pinnedIds: AppId[],
  unpinnedIds: AppId[],
  running: Set<AppId>,
  draggingAppId?: AppId
) {
  return unpinnedIds.filter(
    (id) => running.has(id) || (id === draggingAppId && !pinnedIds.includes(id))
  )
}

/**
 * Rebuilds the full unpinned order from a reordered visible subset while
 * keeping non-running apps in their original hidden slots.
 */
function reconcileUnpinnedOrder(
  snapshot: AppId[],
  visibleOrder: AppId[],
  running: Set<AppId>,
  draggedAppId: AppId
): AppId[] {
  const result: AppId[] = []
  let visibleIndex = 0

  for (const id of snapshot) {
    if (!running.has(id) && id !== draggedAppId) {
      result.push(id)
      continue
    }
    const nextVisible = visibleOrder[visibleIndex]
    visibleIndex += 1
    if (nextVisible) result.push(nextVisible)
  }

  while (visibleIndex < visibleOrder.length) {
    result.push(visibleOrder[visibleIndex])
    visibleIndex += 1
  }

  return result
}

function parseReorderValues(values: string[]) {
  const separatorIndex = values.indexOf(DOCK_SEPARATOR_VALUE)
  if (
    separatorIndex === -1 ||
    values.lastIndexOf(DOCK_SEPARATOR_VALUE) !== separatorIndex
  ) {
    return null
  }

  const seen = new Set<string>()
  const parse = (items: string[]): AppId[] | null => {
    const result: AppId[] = []
    for (const value of items) {
      if (
        value === DOCK_SEPARATOR_VALUE ||
        seen.has(value) ||
        !getAppDefinition(value as AppId)
      ) {
        return null
      }
      seen.add(value)
      result.push(value as AppId)
    }
    return result
  }

  const pinned = parse(values.slice(0, separatorIndex))
  if (!pinned || pinned.some((appId) => !isAppPinnable(appId))) return null
  const visibleUnpinned = parse(values.slice(separatorIndex + 1))
  if (!visibleUnpinned) return null

  return { pinned, visibleUnpinned }
}

/**
 * Owns the dock's transient drag session and persists pinned and unpinned
 * order changes. The separator is a reorder sentinel, so apps can cross it
 * even when the target section has no visible apps.
 */
export function useDockReorder(windows: DockWindows = {}) {
  const order = useDockStore((state) => state.order)
  const unpinnedOrder = useDockStore((state) => state.unpinnedOrder)
  const [drag, setDrag] = React.useState<DragSession | null>(null)
  const dragRef = React.useRef<DragSession | null>(null)
  const [announcement, setAnnouncement] = React.useState("")

  const applyDrag = React.useCallback((next: DragSession | null) => {
    dragRef.current = next
    setDrag(next)
  }, [])

  const isDragging = drag !== null
  const runningIds = React.useMemo(() => getRunningAppIds(windows), [windows])
  const runningSet = React.useMemo(() => new Set(runningIds), [runningIds])
  const persistedVisibleUnpinnedIds = React.useMemo(
    () => getVisibleUnpinnedIds(order, unpinnedOrder, runningSet),
    [order, unpinnedOrder, runningSet]
  )
  const preview = React.useMemo(() => {
    if (!drag) return null
    const dragRunning = new Set(drag.runningIds)
    return {
      pinnedIds: drag.draftPinned,
      unpinnedIds: getVisibleUnpinnedIds(
        drag.draftPinned,
        drag.draftUnpinned,
        dragRunning,
        drag.appId
      ),
    }
  }, [drag])
  const pinnedIds = preview?.pinnedIds ?? order
  const unpinnedIds = preview?.unpinnedIds ?? persistedVisibleUnpinnedIds
  const pinnedApps = React.useMemo(
    () => getOrderedDockApps(pinnedIds),
    [pinnedIds]
  )
  const unpinnedApps = React.useMemo(
    () => getOrderedDockApps(unpinnedIds),
    [unpinnedIds]
  )
  const apps = React.useMemo(
    () => [...pinnedApps, ...unpinnedApps],
    [pinnedApps, unpinnedApps]
  )
  const reorderValues = React.useMemo(
    () => [...pinnedIds, DOCK_SEPARATOR_VALUE, ...unpinnedIds],
    [pinnedIds, unpinnedIds]
  )

  React.useEffect(() => {
    if (!isDragging) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      const current = dragRef.current
      if (!current) return
      applyDrag({
        ...current,
        cancelled: true,
        draftPinned: [...current.pinnedSnapshot],
        draftUnpinned: [...current.unpinnedSnapshot],
      })
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [applyDrag, isDragging])

  const announcePinned = (nextOrder: AppId[], appId: AppId) => {
    const label = getAppDefinition(appId)!.label
    const position = nextOrder.indexOf(appId) + 1
    setAnnouncement(
      `${label} moved to position ${position} of ${nextOrder.length}`
    )
  }

  const startDrag = (appId: AppId) => {
    applyDrag({
      appId,
      pinnedSnapshot: order,
      unpinnedSnapshot: unpinnedOrder,
      runningIds,
      draftPinned: order,
      draftUnpinned: unpinnedOrder,
      cancelled: false,
    })
    setAnnouncement("")
  }

  const updateDrag = (nextValues: string[]) => {
    const current = dragRef.current
    if (!current || current.cancelled) return
    const parsed = parseReorderValues(nextValues)
    if (!parsed) return
    applyDrag({
      ...current,
      draftPinned: parsed.pinned,
      draftUnpinned: reconcileUnpinnedOrder(
        current.unpinnedSnapshot,
        parsed.visibleUnpinned,
        new Set(current.runningIds),
        current.appId
      ),
    })
  }

  const finishDrag = (appId: AppId, pointerCancelled = false) => {
    const session = dragRef.current
    if (!session || session.appId !== appId) return
    applyDrag(null)
    if (session.cancelled || pointerCancelled) return

    const pinnedChanged = !sameOrder(
      session.draftPinned,
      session.pinnedSnapshot
    )
    const unpinnedChanged = !sameOrder(
      session.draftUnpinned,
      session.unpinnedSnapshot
    )
    if (!pinnedChanged && !unpinnedChanged) return

    const store = useDockStore.getState()
    const previousOrder = store.order
    const previousUnpinned = store.unpinnedOrder
    store.setDockLayout(session.draftPinned, session.draftUnpinned)
    const next = useDockStore.getState()
    if (
      sameOrder(previousOrder, next.order) &&
      sameOrder(previousUnpinned, next.unpinnedOrder)
    ) {
      return
    }

    const label = getAppDefinition(appId)!.label
    const wasPinned = session.pinnedSnapshot.includes(appId)
    const nowPinned = session.draftPinned.includes(appId)

    if (wasPinned && !nowPinned) {
      setAnnouncement(`${label} unpinned`)
      return
    }
    if (!wasPinned && nowPinned) {
      const position = next.order.indexOf(appId) + 1
      setAnnouncement(
        `${label} pinned to position ${position} of ${next.order.length}`
      )
      return
    }
    if (wasPinned) {
      announcePinned(next.order, appId)
      return
    }

    const visibleUnpinned = getVisibleUnpinnedIds(
      next.order,
      next.unpinnedOrder,
      new Set(session.runningIds),
      appId
    )
    const position = visibleUnpinned.indexOf(appId) + 1
    setAnnouncement(
      `${label} moved to position ${position} of ${visibleUnpinned.length}`
    )
  }

  const moveApp = (appId: AppId, toIndex: number) => {
    const previousOrder = useDockStore.getState().order
    useDockStore.getState().moveApp(appId, toIndex)
    const nextOrder = useDockStore.getState().order
    if (nextOrder === previousOrder) return
    announcePinned(nextOrder, appId)
  }

  const moveUnpinnedApp = (appId: AppId, toVisibleIndex: number) => {
    if (!Number.isFinite(toVisibleIndex)) return
    const store = useDockStore.getState()
    const currentOrder = store.order
    const currentUnpinned = store.unpinnedOrder
    const running = new Set(getRunningAppIds(windows))
    const visible = getVisibleUnpinnedIds(
      currentOrder,
      currentUnpinned,
      running
    )
    const fromIndex = visible.indexOf(appId)
    if (fromIndex === -1) return
    const target = Math.max(
      0,
      Math.min(visible.length - 1, Math.trunc(toVisibleIndex))
    )
    if (target === fromIndex) return

    const nextVisible = moveDockApp(visible, appId, target)
    const nextUnpinned = reconcileUnpinnedOrder(
      currentUnpinned,
      nextVisible,
      running,
      appId
    )
    if (sameOrder(nextUnpinned, currentUnpinned)) return

    store.setDockLayout(currentOrder, nextUnpinned)
    const label = getAppDefinition(appId)!.label
    setAnnouncement(
      `${label} moved to position ${nextVisible.indexOf(appId) + 1} of ${nextVisible.length}`
    )
  }

  const pinApp = (appId: AppId) => {
    const previousOrder = useDockStore.getState().order
    useDockStore.getState().pinApp(appId)
    const nextOrder = useDockStore.getState().order
    if (nextOrder === previousOrder) return
    const label = getAppDefinition(appId)!.label
    const position = nextOrder.indexOf(appId) + 1
    setAnnouncement(
      `${label} pinned to position ${position} of ${nextOrder.length}`
    )
  }

  const unpinApp = (appId: AppId) => {
    const previousOrder = useDockStore.getState().order
    useDockStore.getState().unpinApp(appId)
    const nextOrder = useDockStore.getState().order
    if (nextOrder === previousOrder) return
    const label = getAppDefinition(appId)!.label
    setAnnouncement(`${label} unpinned`)
  }

  const resetOrder = () => {
    useDockStore.getState().resetOrder()
    setAnnouncement("Dock order reset")
  }

  return {
    apps,
    pinnedApps,
    unpinnedApps,
    pinnedIds,
    unpinnedIds,
    reorderValues,
    pinnedCount: pinnedIds.length,
    order,
    unpinnedOrder,
    draggingAppId: drag?.appId ?? null,
    isDragging,
    announcement,
    canReset: !isDefaultDockLayout(order, unpinnedOrder),
    startDrag,
    updateDrag,
    finishDrag,
    moveApp,
    moveUnpinnedApp,
    pinApp,
    unpinApp,
    resetOrder,
  }
}
