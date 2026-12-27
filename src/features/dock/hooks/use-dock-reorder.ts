import * as React from "react"

import { DOCK_APPS, type AppId } from "@/lib/window/apps"
import { getOrderedDockApps, isDefaultDockOrder } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

/**
 * Owns the dock's transient drag session and persists committed order changes.
 * Reordering is previewed in local state, committed on drop, and restored on
 * Escape or pointer cancellation. Menu moves and resets persist immediately.
 */
export function useDockReorder() {
  const order = useDockStore((state) => state.order)
  const dragSnapshot = React.useRef<AppId[] | null>(null)
  const dragDraft = React.useRef<AppId[] | null>(null)
  const dragCancelled = React.useRef(false)
  const [draftOrder, setDraftOrder] = React.useState<AppId[] | null>(null)
  const [draggingAppId, setDraggingAppId] = React.useState<AppId | null>(null)
  const [announcement, setAnnouncement] = React.useState("")

  const visibleOrder = draftOrder ?? order
  const apps = React.useMemo(
    () => getOrderedDockApps(visibleOrder),
    [visibleOrder]
  )
  const appIds = React.useMemo(() => apps.map((app) => app.id), [apps])

  React.useEffect(() => {
    if (!draggingAppId) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      dragCancelled.current = true
      setDraftOrder(dragSnapshot.current)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [draggingAppId])

  const announceMove = (nextOrder: AppId[], appId: AppId) => {
    const nextApps = getOrderedDockApps(nextOrder)
    const position = nextApps.findIndex((app) => app.id === appId) + 1
    const label = DOCK_APPS.find((app) => app.id === appId)!.label
    setAnnouncement(
      `${label} moved to position ${position} of ${nextApps.length}`
    )
  }

  const startDrag = (appId: AppId) => {
    dragSnapshot.current = order
    dragDraft.current = order
    dragCancelled.current = false
    setDraftOrder(order)
    setDraggingAppId(appId)
    setAnnouncement("")
  }

  const updateDrag = (nextOrder: AppId[]) => {
    dragDraft.current = nextOrder
    setDraftOrder(nextOrder)
  }

  const finishDrag = (appId: AppId, pointerCancelled = false) => {
    const cancelled = pointerCancelled || dragCancelled.current
    const snapshot = dragSnapshot.current!
    const nextOrder = cancelled ? snapshot : dragDraft.current!
    const changed = nextOrder.some((id, index) => id !== snapshot[index])

    dragSnapshot.current = null
    dragDraft.current = null
    dragCancelled.current = false
    setDraftOrder(null)
    setDraggingAppId(null)

    if (!changed) return
    useDockStore.getState().setOrder(nextOrder)
    announceMove(nextOrder, appId)
  }

  const moveApp = (appId: AppId, toIndex: number) => {
    const previousOrder = useDockStore.getState().order
    useDockStore.getState().moveApp(appId, toIndex)
    const nextOrder = useDockStore.getState().order
    if (nextOrder === previousOrder) return
    announceMove(nextOrder, appId)
  }

  const resetOrder = () => {
    useDockStore.getState().resetOrder()
    setAnnouncement("Dock order reset")
  }

  return {
    apps,
    appIds,
    order,
    draggingAppId,
    isDragging: draggingAppId !== null,
    announcement,
    canReset: !isDefaultDockOrder(order),
    startDrag,
    updateDrag,
    finishDrag,
    moveApp,
    resetOrder,
  }
}
