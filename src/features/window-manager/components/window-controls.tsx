import { Copy, Minus, Square, X } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Minimize, maximize/restore, and close buttons for a window title bar. */
export function WindowControls({
  maximized,
  onMinimize,
  onMaximize,
  onClose,
}: {
  maximized: boolean
  onMinimize: () => void
  onMaximize: () => void
  onClose: () => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        type="button"
        variant="windowControl"
        size="icon-xs"
        data-window-control
        aria-label="Minimize"
        onClick={onMinimize}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <Minus />
      </Button>
      <Button
        type="button"
        variant="windowControl"
        size="icon-xs"
        data-window-control
        aria-label={maximized ? "Restore" : "Maximize"}
        onClick={onMaximize}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        {maximized ? <Copy /> : <Square />}
      </Button>
      <Button
        type="button"
        variant="windowControl"
        size="icon-xs"
        data-window-control
        aria-label="Close"
        onClick={onClose}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <X />
      </Button>
    </div>
  )
}
