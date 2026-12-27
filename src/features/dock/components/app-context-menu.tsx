import type { ReactNode } from "react"

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"

/** Context-menu actions for moving an app within its dock section. */
export type DockItemReorderActions = {
  canMoveLeft: boolean
  canMoveRight: boolean
  canReset: boolean
  onMoveLeft: () => void
  onMoveRight: () => void
  onResetOrder: () => void
}

/**
 * Shared app context menu for dock items and the app drawer. Quit is only
 * rendered while the app has open windows.
 */
export function AppContextMenu({
  children,
  triggerClassName = "flex items-end justify-center",
  hasInstances,
  pinned,
  onNewWindow,
  onTogglePin,
  onQuit,
  onOpenChange,
  reorder,
}: {
  children: ReactNode
  triggerClassName?: string
  hasInstances: boolean
  pinned: boolean
  onNewWindow?: () => void
  onTogglePin?: () => void
  onQuit?: () => void
  onOpenChange?: (open: boolean) => void
  reorder?: DockItemReorderActions
}) {
  const showTopActions = Boolean(onNewWindow || onTogglePin)

  return (
    <ContextMenu onOpenChange={onOpenChange}>
      <ContextMenuTrigger className={triggerClassName}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent positionerClassName="z-[250]">
        {onNewWindow && (
          <ContextMenuItem onClick={onNewWindow}>New Window</ContextMenuItem>
        )}
        {onTogglePin && (
          <ContextMenuItem onClick={onTogglePin}>
            {pinned ? "Unpin from Dock" : "Pin to Dock"}
          </ContextMenuItem>
        )}
        {reorder && (
          <>
            {showTopActions && <ContextMenuSeparator />}
            <ContextMenuItem
              disabled={!reorder.canMoveLeft}
              onClick={reorder.onMoveLeft}
            >
              Move Left
            </ContextMenuItem>
            <ContextMenuItem
              disabled={!reorder.canMoveRight}
              onClick={reorder.onMoveRight}
            >
              Move Right
            </ContextMenuItem>
            <ContextMenuItem
              disabled={!reorder.canReset}
              onClick={reorder.onResetOrder}
            >
              Reset Dock Order
            </ContextMenuItem>
          </>
        )}
        {hasInstances && onQuit && (
          <>
            {(showTopActions || reorder) && <ContextMenuSeparator />}
            <ContextMenuItem variant="destructive" onClick={onQuit}>
              Quit Window
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}
