import * as React from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { AppearancePage } from "@/features/settings/components/appearance-page"
import { DisplaySoundPage } from "@/features/settings/components/display-sound-page"
import { NetworkPage } from "@/features/settings/components/network-page"
import { PowerSessionPage } from "@/features/settings/components/power-session-page"
import {
  SettingsRail,
  type SettingsTabId,
} from "@/features/settings/components/settings-rail"

const SETTINGS_PAGES: Record<SettingsTabId, React.ComponentType> = {
  appearance: AppearancePage,
  "display-sound": DisplaySoundPage,
  network: NetworkPage,
  "power-session": PowerSessionPage,
}

/** Settings window with a collapsible section sidebar and active page. */
export function SettingsApp() {
  const [activeTab, setActiveTab] = React.useState<SettingsTabId>("appearance")
  const ActivePage = SETTINGS_PAGES[activeTab]

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "14rem",
          "--sidebar-width-icon": "3rem",
        } as React.CSSProperties
      }
      className="@container/settings relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground"
    >
      <SettingsRail activeTab={activeTab} onSelectTab={setActiveTab} />
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <ActivePage />
      </div>
    </SidebarProvider>
  )
}
