import * as React from "react"
import { motion, Reorder, useMotionValue, useReducedMotion } from "motion/react"
import { LayoutGrid, Trash2 } from "lucide-react"

import { getAppIcon } from "@/components/app-icon"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppDrawer } from "@/features/dock/components/app-drawer"
import { DockItem } from "@/features/dock/components/dock-item"
import {
  DOCK_SEPARATOR_VALUE,
  useDockReorder,
} from "@/features/dock/hooks/use-dock-reorder"
import { useDockVisibility } from "@/features/dock/hooks/use-dock-visibility"
import { getDockInstances } from "@/features/dock/lib/dock"
import { TRASH_PATH } from "@/lib/filesystem/path"
import { DOCK_ICON_METRICS } from "@/lib/window/dock-preferences"
import {
  getAppDefinition,
  isAppPinnable,
  type AppDefinition,
  type AppId,
} from "@/lib/window/apps"
import { cn } from "@/lib/utils"
import { useDockStore } from "@/store/dock"
import { useWindowStore } from "@/store/windows"

/**
 * Desktop dock with pointer-proximity magnification, an applications drawer,
 * and persisted pinned and unpinned app ordering. The separator is a reorder
 * sentinel so apps can cross it even when one side has no visible apps.
 */
export function Dock() {
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const bounds = useWindowStore((state) => state.bounds)
  const autoHide = useDockStore((state) => state.autoHide)
  const magnification = useDockStore((state) => state.magnification)
  const iconSize = useDockStore((state) => state.iconSize)
  const iconMetrics = DOCK_ICON_METRICS[iconSize]
  const reduceMotion = useReducedMotion()
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const pointerInsideRef = React.useRef(false)
  const pointerXRef = React.useRef<number | null>(null)
  const layoutAnimationsRef = React.useRef(new Set<string>())
  const hiddenRef = React.useRef(false)
  const draggingRef = React.useRef(false)
  const drawerOpenRef = React.useRef(false)
  const {
    pinnedIds,
    unpinnedIds,
    reorderValues,
    order,
    isDragging,
    announcement,
    canReset,
    startDrag,
    updateDrag,
    finishDrag,
    moveApp,
    moveUnpinnedApp,
    pinApp,
    unpinApp,
    resetOrder,
  } = useDockReorder(windows)
  const { cardRef, hidden } = useDockVisibility(
    windows,
    bounds,
    isDragging,
    autoHide
  )

  const resumeMagnification = React.useCallback(() => {
    if (
      !magnification ||
      layoutAnimationsRef.current.size > 0 ||
      !pointerInsideRef.current ||
      pointerXRef.current === null ||
      hiddenRef.current ||
      draggingRef.current ||
      drawerOpenRef.current
    ) {
      return
    }
    mouseX.set(pointerXRef.current)
  }, [magnification, mouseX])

  React.useEffect(() => {
    if (!magnification) {
      mouseX.set(Number.POSITIVE_INFINITY)
      return
    }
    resumeMagnification()
  }, [magnification, mouseX, resumeMagnification])

  React.useEffect(() => {
    hiddenRef.current = hidden
    draggingRef.current = isDragging
    if (hidden) mouseX.set(Number.POSITIVE_INFINITY)
  }, [hidden, isDragging, mouseX])

  React.useEffect(() => {
    const wasOpen = drawerOpenRef.current
    drawerOpenRef.current = drawerOpen
    if (drawerOpen) {
      mouseX.set(Number.POSITIVE_INFINITY)
    } else if (wasOpen) {
      resumeMagnification()
    }
  }, [drawerOpen, mouseX, resumeMagnification])

  const startLayoutAnimation = React.useCallback((value: string) => {
    layoutAnimationsRef.current.add(value)
  }, [])

  const completeLayoutAnimation = React.useCallback(
    (value: string) => {
      layoutAnimationsRef.current.delete(value)
      resumeMagnification()
    },
    [resumeMagnification]
  )

  React.useEffect(() => {
    const active = layoutAnimationsRef.current
    if (active.size === 0) return
    const values = new Set(reorderValues)
    let pruned = false
    for (const value of active) {
      if (!values.has(value)) {
        active.delete(value)
        pruned = true
      }
    }
    if (pruned) resumeMagnification()
  }, [reorderValues, resumeMagnification])

  const renderApp = (app: AppDefinition, pinned: boolean) => {
    const pinnedIndex = pinnedIds.indexOf(app.id)
    const unpinnedIndex = unpinnedIds.indexOf(app.id)
    return (
      <Reorder.Item
        key={app.id}
        value={app.id}
        as="li"
        tabIndex={-1}
        data-dock-app={app.id}
        onDragStart={() => {
          startDrag(app.id)
          mouseX.set(Number.POSITIVE_INFINITY)
        }}
        onDragEnd={(event) =>
          finishDrag(app.id, event.type === "pointercancel")
        }
        onLayoutAnimationStart={() => startLayoutAnimation(app.id)}
        onLayoutAnimationComplete={() => completeLayoutAnimation(app.id)}
        whileDrag={reduceMotion ? undefined : { scale: 1.06, zIndex: 30 }}
        transition={reduceMotion ? { duration: 0 } : undefined}
        style={{ originY: 1 }}
        className="flex cursor-grab items-end justify-center active:cursor-grabbing"
      >
        <DockItem
          label={app.label}
          icon={getAppIcon(app.id)}
          mouseX={mouseX}
          instances={getDockInstances(windows, focusedId, app.id)}
          pinned={pinned}
          tooltipDisabled={isDragging}
          magnification={magnification}
          iconSize={iconSize}
          reorder={
            pinned
              ? {
                  canMoveLeft: pinnedIndex > 0,
                  canMoveRight: pinnedIndex < pinnedIds.length - 1,
                  canReset,
                  onMoveLeft: () => moveApp(app.id, pinnedIndex - 1),
                  onMoveRight: () => moveApp(app.id, pinnedIndex + 1),
                  onResetOrder: resetOrder,
                }
              : {
                  canMoveLeft: unpinnedIndex > 0,
                  canMoveRight: unpinnedIndex < unpinnedIds.length - 1,
                  canReset,
                  onMoveLeft: () => moveUnpinnedApp(app.id, unpinnedIndex - 1),
                  onMoveRight: () => moveUnpinnedApp(app.id, unpinnedIndex + 1),
                  onResetOrder: resetOrder,
                }
          }
          onSelect={() => useWindowStore.getState().toggleAppMinimize(app.id)}
          onNewWindow={() => useWindowStore.getState().openWindow(app.id)}
          onTogglePin={
            isAppPinnable(app.id)
              ? () => (pinned ? unpinApp(app.id) : pinApp(app.id))
              : undefined
          }
          onQuit={() => useWindowStore.getState().quitApp(app.id)}
        />
      </Reorder.Item>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: hidden ? 0 : 1, y: hidden ? 96 : 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={cn(
        "pointer-events-none z-40 flex justify-center px-3",
        autoHide ? "fixed inset-x-0 bottom-3" : "relative w-full shrink-0"
      )}
    >
      <Card
        ref={cardRef}
        variant="dock"
        onMouseMove={(event) => {
          pointerInsideRef.current = true
          pointerXRef.current = event.clientX
          if (
            !magnification ||
            hidden ||
            isDragging ||
            drawerOpen ||
            layoutAnimationsRef.current.size > 0
          ) {
            return
          }
          mouseX.set(event.clientX)
        }}
        onMouseLeave={() => {
          pointerInsideRef.current = false
          pointerXRef.current = null
          mouseX.set(Number.POSITIVE_INFINITY)
        }}
        aria-hidden={hidden}
        inert={hidden}
        className={cn(
          "w-fit",
          hidden ? "pointer-events-none" : "pointer-events-auto"
        )}
      >
        <TooltipProvider>
          <Reorder.Group
            as="ul"
            axis="x"
            values={reorderValues}
            onReorder={updateDrag}
            aria-label="Dock"
            className="flex items-end gap-1.5"
            onMouseLeave={() => {
              pointerInsideRef.current = false
              pointerXRef.current = null
              mouseX.set(Number.POSITIVE_INFINITY)
            }}
          >
            <li className="flex items-end justify-center">
              <DockItem
                label="Applications"
                icon={LayoutGrid}
                mouseX={mouseX}
                tooltipDisabled={isDragging}
                magnification={magnification}
                iconSize={iconSize}
                applicationsMenu={{
                  canCloseAllWindows: Object.keys(windows).length > 0,
                  canResetOrder: canReset,
                  onCloseAllWindows: () =>
                    useWindowStore.getState().closeAllWindows(),
                  onResetOrder: resetOrder,
                }}
                onSelect={() => setDrawerOpen(true)}
              />
            </li>
            {reorderValues.map((value) => {
              if (value === DOCK_SEPARATOR_VALUE) {
                return (
                  <Reorder.Item
                    key={DOCK_SEPARATOR_VALUE}
                    value={DOCK_SEPARATOR_VALUE}
                    as="li"
                    drag={false}
                    tabIndex={-1}
                    aria-hidden="true"
                    data-dock-separator=""
                    onLayoutAnimationStart={() =>
                      startLayoutAnimation(DOCK_SEPARATOR_VALUE)
                    }
                    onLayoutAnimationComplete={() =>
                      completeLayoutAnimation(DOCK_SEPARATOR_VALUE)
                    }
                    style={{
                      height: iconMetrics.separatorHeight,
                      marginBottom: iconMetrics.separatorGap,
                    }}
                    className="mx-1 self-end"
                  >
                    <Separator
                      orientation="vertical"
                      className="h-full bg-foreground/10"
                    />
                  </Reorder.Item>
                )
              }
              const app = getAppDefinition(value as AppId)
              if (!app) return null
              return renderApp(app, pinnedIds.includes(app.id))
            })}
            <li className="flex items-end justify-center">
              <DockItem
                label="Trash"
                icon={Trash2}
                mouseX={mouseX}
                tooltipDisabled={isDragging}
                magnification={magnification}
                iconSize={iconSize}
                dangerous
                onSelect={() =>
                  useWindowStore.getState().openFinderWindow(TRASH_PATH)
                }
              />
            </li>
          </Reorder.Group>
          <span role="status" aria-live="polite" className="sr-only">
            {announcement}
          </span>
          <AppDrawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            pinnedOrder={order}
            onPin={pinApp}
            onUnpin={unpinApp}
          />
        </TooltipProvider>
      </Card>
    </motion.div>
  )
}
