import { Monitor } from "lucide-react"

import { Dock } from "@/components/dashboard/dock"
import { TopBar } from "@/components/dashboard/top-bar"
import { WindowLayer } from "@/components/dashboard/windows/window-layer"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useIsMobile } from "@/hooks/use-mobile"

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
    <div className="flex h-svh w-full flex-col overflow-hidden bg-background bg-[image:var(--wallpaper)] bg-cover bg-center p-2 text-foreground sm:p-3">
      <div className="flex h-full w-full flex-col gap-2">
        <TopBar />
        <main className="relative min-h-0 flex-1 overflow-hidden">
          <WindowLayer />
        </main>
        <Dock />
      </div>
    </div>
  )
}

export default App
