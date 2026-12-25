import { Palette } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export type SettingsTabId = "appearance"

/** Settings sections available in the left rail. */
export const SETTINGS_TABS: Array<{
  id: SettingsTabId
  label: string
}> = [{ id: "appearance", label: "Appearance" }]

type SettingsRailProps = {
  activeTab: SettingsTabId
  onSelectTab: (tab: SettingsTabId) => void
}

/** Icon rail for switching between Settings sections. */
export function SettingsRail({ activeTab, onSelectTab }: SettingsRailProps) {
  return (
    <Sidebar
      collapsible="none"
      aria-label="Settings sections"
      className="w-[52px] shrink-0 items-center border-r border-sidebar-border bg-sidebar py-2 text-sidebar-foreground"
    >
      <TooltipProvider>
        <SidebarContent>
          <nav
            aria-label="Settings"
            className="flex w-full flex-1 flex-col items-center px-1"
          >
            <SidebarGroup className="p-0">
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {SETTINGS_TABS.map((tab) => {
                    const active = activeTab === tab.id

                    return (
                      <SidebarMenuItem key={tab.id}>
                        <SidebarMenuButton
                          type="button"
                          tooltip={{ children: tab.label, hidden: false }}
                          isActive={active}
                          aria-label={tab.label}
                          aria-current={active ? "page" : undefined}
                          onClick={() => onSelectTab(tab.id)}
                          className={cn(
                            "relative size-9 justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                            active &&
                              "data-active:bg-primary/10 data-active:text-primary data-active:hover:bg-primary/15 data-active:hover:text-primary"
                          )}
                        >
                          <Palette aria-hidden="true" className="size-4" />
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </nav>
        </SidebarContent>
      </TooltipProvider>
    </Sidebar>
  )
}
