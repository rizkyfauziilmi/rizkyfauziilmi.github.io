import {
  FileText,
  Folder,
  House,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { HOME_PATH } from "@/lib/filesystem/filesystem"
import { joinPath, TRASH_PATH } from "@/lib/filesystem/path"

type Shortcut = {
  label: string
  path: string
  icon: LucideIcon
}

const PLACE_SHORTCUTS: Shortcut[] = [
  { label: "Home", path: HOME_PATH, icon: House },
  {
    label: "Documents",
    path: joinPath(HOME_PATH, "Documents"),
    icon: FileText,
  },
  { label: "Skills", path: joinPath(HOME_PATH, "skills"), icon: Sparkles },
]

const SYSTEM_SHORTCUTS: Shortcut[] = [
  ...["/etc", "/usr", "/var", "/tmp", "/opt"].map((path) => ({
    label: path,
    path,
    icon: Folder,
  })),
  { label: "Trash", path: TRASH_PATH, icon: Trash2 },
]

const SIDEBAR_SECTIONS = [
  { label: "Places", shortcuts: PLACE_SHORTCUTS },
  { label: "System", shortcuts: SYSTEM_SHORTCUTS },
]

type FinderSidebarProps = {
  path: string
  onNavigate: (path: string) => void
}

/** Folder shortcuts for the read-only Finder workspace. */
export function FinderSidebar({ path, onNavigate }: FinderSidebarProps) {
  return (
    <Sidebar
      collapsible="none"
      aria-label="Finder places"
      className="w-[188px] shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <SidebarHeader className="px-3 py-2">
        <span className="font-heading text-xs font-semibold tracking-tight">
          Finder
        </span>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Places" className="px-1 pb-2">
          {SIDEBAR_SECTIONS.map((section) => (
            <SidebarGroup key={section.label}>
              <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {section.shortcuts.map((shortcut) => {
                    const Icon = shortcut.icon
                    const active = path === shortcut.path
                    return (
                      <SidebarMenuItem key={shortcut.path}>
                        <SidebarMenuButton
                          type="button"
                          isActive={active}
                          aria-current={active ? "page" : undefined}
                          onClick={() => onNavigate(shortcut.path)}
                        >
                          <Icon aria-hidden="true" />
                          <span className="truncate">{shortcut.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
    </Sidebar>
  )
}
