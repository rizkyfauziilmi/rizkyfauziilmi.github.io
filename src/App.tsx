import { ErrorBoundary } from "react-error-boundary"
import { Monitor, RotateCw } from "lucide-react"

import { ErrorFallback } from "@/components/error-fallback"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useIsMobile } from "@/hooks/use-mobile"
import { DesktopLayout } from "@/layouts/desktop-layout"

/** Blocks small viewports with a notice and renders the desktop shell otherwise. */
export function App() {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <div className="flex min-h-svh w-full items-center justify-center bg-background p-4 text-foreground">
        <Alert variant="destructive" className="max-w-md">
          <Monitor />
          <AlertTitle>Mobile view is not available yet</AlertTitle>
          <AlertDescription>
            Please open this page on a desktop device.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <ErrorBoundary
      onError={(error, info) => {
        console.error("[desktop] render error", error, info.componentStack)
      }}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <ErrorFallback
          title="Desktop crashed"
          error={error}
          onRetry={resetErrorBoundary}
          action={{
            label: "Reload page",
            icon: <RotateCw />,
            href: "/",
          }}
          className="min-h-svh bg-background"
        />
      )}
    >
      <DesktopLayout />
    </ErrorBoundary>
  )
}

export default App
