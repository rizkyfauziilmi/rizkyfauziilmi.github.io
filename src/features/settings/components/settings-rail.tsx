import {
  BatteryCharging,
  CalendarDays,
  Clock,
  Cog,
  Info,
  MonitorCog,
  Palette,
  PanelBottom,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Wifi,
  type LucideIcon,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export type SettingsTabId =
  | "appearance"
  | "dock"
  | "display-sound"
  | "date-time"
  | "calendar"
  | "network"
  | "power-session"
  | "system"
  | "about"

/** Settings sections available in the left rail. */
export const SETTINGS_TABS: Array<{
  id: SettingsTabId
  label: string
  icon: LucideIcon
}> = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "dock", label: "Dock", icon: PanelBottom },
  { id: "display-sound", label: "Display & Sound", icon: MonitorCog },
  { id: "date-time", label: "Date & Time", icon: Clock },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "network", label: "Network", icon: Wifi },
  { id: "power-session", label: "Power & Session", icon: BatteryCharging },
  { id: "system", label: "System", icon: Cog },
  { id: "about", label: "About", icon: Info },
]

type SettingsRailProps = {
  activeTab: SettingsTabId
  onSelectTab: (tab: SettingsTabId) => void
}

/** Collapsible sidebar for switching between Settings sections. */
export function SettingsRail({ activeTab, onSelectTab }: SettingsRailProps) {
  const { open, toggleSidebar } = useSidebar()
  const toggleLabel = open ? "Collapse sidebar" : "Expand sidebar"
  const ToggleIcon = open ? PanelLeftClose : PanelLeftOpen

  return (
    <Sidebar
      collapsible="icon"
      aria-label="Settings sections"
      className="absolute inset-y-0 left-0 z-20 h-full border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <TooltipProvider>
        <SidebarHeader className="p-2">
          <div className="flex h-10 items-center gap-2.5 rounded-lg px-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <Settings className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
              <span className="truncate text-sm leading-tight font-semibold">
                Settings
              </span>
              <span className="truncate text-[11px] leading-tight text-muted-foreground">
                Desktop preferences
              </span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <nav aria-label="Settings" className="flex flex-1 flex-col px-2">
            <SidebarGroup className="p-0">
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {SETTINGS_TABS.map((tab) => {
                    const active = activeTab === tab.id
                    const Icon = tab.icon

                    return (
                      <SidebarMenuItem key={tab.id}>
                        <SidebarMenuButton
                          type="button"
                          tooltip={tab.label}
                          isActive={active}
                          aria-label={tab.label}
                          aria-current={active ? "page" : undefined}
                          onClick={() => onSelectTab(tab.id)}
                          className={cn(
                            "h-9 gap-2.5 rounded-lg px-2.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                            active &&
                              "data-active:bg-primary/10 data-active:text-primary data-active:hover:bg-primary/15 data-active:hover:text-primary"
                          )}
                        >
                          <Icon aria-hidden="true" className="size-4" />
                          <span className="truncate group-data-[collapsible=icon]:hidden">
                            {tab.label}
                          </span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </nav>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                tooltip={toggleLabel}
                aria-label={toggleLabel}
                onClick={toggleSidebar}
                className="h-9 gap-2.5 rounded-lg px-2.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
              >
                <ToggleIcon aria-hidden="true" className="size-4" />
                <span className="truncate group-data-[collapsible=icon]:hidden">
                  {toggleLabel}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </TooltipProvider>
    </Sidebar>
  )
}
