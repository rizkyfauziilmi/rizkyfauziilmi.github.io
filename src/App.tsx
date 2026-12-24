import { Monitor } from "lucide-react"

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

  return <DesktopLayout />
}

export default App
