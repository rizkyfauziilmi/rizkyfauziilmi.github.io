import type { ReactNode } from "react"
import { getErrorMessage } from "react-error-boundary"
import { RotateCcw, TriangleAlert } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Secondary action rendered beside the retry button in an error fallback. */
export type ErrorFallbackAction = {
  label: string
  icon?: ReactNode
  /** Called when the action is a button. */
  onClick?: () => void
  /** Renders the action as a link when set. */
  href?: string
}

export type ErrorFallbackProps = {
  title: string
  error: unknown
  onRetry: () => void
  action?: ErrorFallbackAction
  className?: string
}

/**
 * Centered crash notice with retry and an optional secondary action.
 * Used inside app windows, Code terminal panes, and the desktop shell.
 */
export function ErrorFallback({
  title,
  error,
  onRetry,
  action,
  className,
}: ErrorFallbackProps) {
  const message = getErrorMessage(error) || "An unexpected error occurred."

  return (
    <div
      className={cn(
        "flex h-full items-center justify-center bg-inset p-4",
        className
      )}
    >
      <div className="flex w-full max-w-md flex-col gap-3">
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw />
            Retry
          </Button>
          {action ? (
            action.href ? (
              <Button
                nativeButton={false}
                variant="outline"
                size="sm"
                render={<a href={action.href} />}
              >
                {action.icon}
                {action.label}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={action.onClick}
              >
                {action.icon}
                {action.label}
              </Button>
            )
          ) : null}
        </div>
      </div>
    </div>
  )
}
