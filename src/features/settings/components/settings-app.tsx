import * as React from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { AboutPage } from "@/features/settings/components/about-page"
import { AppearancePage } from "@/features/settings/components/appearance-page"
import { CalendarPage } from "@/features/settings/components/calendar-page"
import { DateTimePage } from "@/features/settings/components/date-time-page"
import { DisplaySoundPage } from "@/features/settings/components/display-sound-page"
import { DockPage } from "@/features/settings/components/dock-page"
import { NetworkPage } from "@/features/settings/components/network-page"
import { PowerSessionPage } from "@/features/settings/components/power-session-page"
import {
  SettingsRail,
  type SettingsTabId,
} from "@/features/settings/components/settings-rail"
import { SystemPage } from "@/features/settings/components/system-page"

const SETTINGS_PAGES: Record<
  Exclude<SettingsTabId, "system">,
  React.ComponentType
> = {
  appearance: AppearancePage,
  dock: DockPage,
  "display-sound": DisplaySoundPage,
  "date-time": DateTimePage,
  calendar: CalendarPage,
  network: NetworkPage,
  "power-session": PowerSessionPage,
  about: AboutPage,
}

/** Settings window with a collapsible section sidebar and active page. */
export function SettingsApp() {
  const [activeTab, setActiveTab] = React.useState<SettingsTabId>("appearance")
  const ActivePage = activeTab === "system" ? null : SETTINGS_PAGES[activeTab]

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
        {ActivePage ? (
          <ActivePage />
        ) : (
          <SystemPage onManageWallpapers={() => setActiveTab("appearance")} />
        )}
      </div>
    </SidebarProvider>
  )
}
