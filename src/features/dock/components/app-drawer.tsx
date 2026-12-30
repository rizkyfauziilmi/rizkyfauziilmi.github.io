import * as React from "react"

import { AppIcon } from "@/components/app-icon"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { AppContextMenu } from "@/features/dock/components/app-context-menu"
import { getDockInstances } from "@/features/dock/lib/dock"
import { APPS, isAppPinnable, type AppId } from "@/lib/window/apps"
import { useWindowStore } from "@/store/windows"

/**
 * App drawer listing every catalog app in a CommandDialog. Rows open or focus
 * an app and share the app context menu with dock items.
 */
export function AppDrawer({
  open,
  onOpenChange,
  pinnedOrder,
  onPin,
  onUnpin,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  pinnedOrder: AppId[]
  onPin: (appId: AppId) => void
  onUnpin: (appId: AppId) => void
}) {
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const [openMenuAppId, setOpenMenuAppId] = React.useState<AppId | null>(null)

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setOpenMenuAppId(null)
    onOpenChange(nextOpen)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Applications"
      description="Open an app or manage whether it stays pinned to the dock."
      modal={false}
      disablePointerDismissal={openMenuAppId !== null}
      showCloseButton
      className="sm:max-w-md"
    >
      <Command label="Applications">
        <CommandInput placeholder="Search apps..." autoFocus />
        <CommandList label="Applications">
          <CommandEmpty>No apps found.</CommandEmpty>
          <CommandGroup heading="Applications">
            {APPS.map((app) => {
              const instances = getDockInstances(windows, focusedId, app.id)
              const pinned = pinnedOrder.includes(app.id)
              return (
                <AppContextMenu
                  key={app.id}
                  triggerClassName="block"
                  hasInstances={instances.length > 0}
                  pinned={pinned}
                  onNewWindow={() => {
                    useWindowStore.getState().openWindow(app.id)
                    handleOpenChange(false)
                  }}
                  onTogglePin={
                    isAppPinnable(app.id)
                      ? () => {
                          if (pinned) onUnpin(app.id)
                          else onPin(app.id)
                          handleOpenChange(false)
                        }
                      : undefined
                  }
                  onQuit={() => {
                    useWindowStore.getState().quitApp(app.id)
                    handleOpenChange(false)
                  }}
                  onOpenChange={(menuOpen) =>
                    setOpenMenuAppId((current) =>
                      menuOpen ? app.id : current === app.id ? null : current
                    )
                  }
                >
                  <CommandItem
                    value={app.label}
                    keywords={[app.id]}
                    onSelect={() => {
                      useWindowStore.getState().openOrFocusApp(app.id)
                      handleOpenChange(false)
                    }}
                  >
                    <AppIcon appId={app.id} />
                    <span>{app.label}</span>
                  </CommandItem>
                </AppContextMenu>
              )
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
