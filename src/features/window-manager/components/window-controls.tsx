import { Copy, Minus, Square, X } from "lucide-react"

const controlClass =
  "inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-primary transition-colors select-none hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"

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
      <button
        type="button"
        data-window-control
        aria-label="Minimize"
        onClick={onMinimize}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        className={controlClass}
      >
        <Minus size={12} strokeWidth={2} />
      </button>
      <button
        type="button"
        data-window-control
        aria-label={maximized ? "Restore" : "Maximize"}
        onClick={onMaximize}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        className={controlClass}
      >
        {maximized ? (
          <Copy size={12} strokeWidth={2} />
        ) : (
          <Square size={12} strokeWidth={2} />
        )}
      </button>
      <button
        type="button"
        data-window-control
        aria-label="Close"
        onClick={onClose}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        className={controlClass}
      >
        <X size={12} strokeWidth={2} />
      </button>
    </div>
  )
}
