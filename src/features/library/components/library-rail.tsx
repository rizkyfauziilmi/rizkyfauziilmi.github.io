import { BookCheck, BookOpen, LibraryBig, type LucideIcon } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  LIBRARY_SHELVES,
  type LibraryShelf,
  type LibraryStats,
} from "@/lib/library/library"
import { cn } from "@/lib/utils"

const SHELF_ICONS: Record<LibraryShelf, LucideIcon> = {
  all: LibraryBig,
  reading: BookOpen,
  finished: BookCheck,
}

type LibraryRailProps = {
  shelf: LibraryShelf
  stats: LibraryStats
  onSelectShelf: (shelf: LibraryShelf) => void
}

function countForShelf(shelf: LibraryShelf, stats: LibraryStats) {
  if (shelf === "reading") return stats.reading
  if (shelf === "finished") return stats.finished
  return stats.total
}

/** Icon rail for switching between the library shelves. */
export function LibraryRail({ shelf, stats, onSelectShelf }: LibraryRailProps) {
  return (
    <Sidebar
      collapsible="none"
      aria-label="Library shelves"
      className="w-[52px] shrink-0 items-center border-r border-sidebar-border bg-sidebar py-2 text-sidebar-foreground"
    >
      <TooltipProvider>
        <SidebarContent>
          <nav
            aria-label="Shelves"
            className="flex w-full flex-1 flex-col items-center px-1"
          >
            <SidebarGroup className="p-0">
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {LIBRARY_SHELVES.map((item) => {
                    const Icon = SHELF_ICONS[item.id]
                    const active = shelf === item.id
                    const count = countForShelf(item.id, stats)
                    const label = `${item.label}, ${count} ${
                      count === 1 ? "book" : "books"
                    }`

                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          type="button"
                          tooltip={{ children: item.label, hidden: false }}
                          isActive={active}
                          aria-label={label}
                          aria-current={active ? "page" : undefined}
                          onClick={() => onSelectShelf(item.id)}
                          className={cn(
                            "relative size-9 justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                            active &&
                              "data-active:bg-primary/10 data-active:text-primary data-active:hover:bg-primary/15 data-active:hover:text-primary"
                          )}
                        >
                          <Icon aria-hidden="true" className="size-4" />
                        </SidebarMenuButton>
                        <SidebarMenuBadge
                          aria-hidden="true"
                          className="top-0! right-0! h-4 min-w-4 rounded-full bg-secondary px-1 py-0 text-[10px] leading-none font-semibold text-secondary-foreground tabular-nums"
                        >
                          {count}
                        </SidebarMenuBadge>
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
