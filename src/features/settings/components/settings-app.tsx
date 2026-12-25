import * as React from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { AppearancePage } from "@/features/settings/components/appearance-page"
import {
  SettingsRail,
  type SettingsTabId,
} from "@/features/settings/components/settings-rail"

/** Settings window with a left section rail and the Appearance page. */
export function SettingsApp() {
  const [activeTab, setActiveTab] = React.useState<SettingsTabId>("appearance")

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "52px" } as React.CSSProperties}
      className="@container/settings flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground"
    >
      <SettingsRail activeTab={activeTab} onSelectTab={setActiveTab} />
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <AppearancePage />
      </div>
    </SidebarProvider>
  )
}
