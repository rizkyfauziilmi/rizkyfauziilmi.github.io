import { Dock } from "@/features/dock/components/dock"
import { TopBar } from "@/features/top-bar/components/top-bar"
import { WindowLayer } from "@/features/window-manager/components/window-layer"

export function DesktopLayout() {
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
