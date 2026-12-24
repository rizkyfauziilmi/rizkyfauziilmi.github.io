import * as React from "react"
import {
  Check,
  Copy,
  Inbox,
  Mail,
  Star,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { PlatformLogo } from "@/features/mail/components/platform-logo"
import { getInitials } from "@/lib/common/initials"
import { CONTACT_EMAIL } from "@/features/mail/lib/contact"
import { MAIL_FOLDERS, type MailFolder } from "@/lib/mail/mail"
import { MAIL_PLATFORMS } from "@/lib/mail/platforms"
import { USER } from "@/lib/session/profile"
import { cn } from "@/lib/utils"

const FOLDER_ICONS: Record<MailFolder, LucideIcon> = {
  inbox: Inbox,
  unread: Mail,
  starred: Star,
  trash: Trash2,
  contact: UserRound,
}

type MailRailProps = {
  folder: MailFolder
  unreadCount: number
  trashedCount: number
  onSelectFolder: (folder: MailFolder) => void
}

function getFolderBadge(
  folder: MailFolder,
  unreadCount: number,
  trashedCount: number
) {
  if (folder === "inbox" && unreadCount > 0) {
    return { count: unreadCount, description: `${unreadCount} unread` }
  }
  if (folder === "trash" && trashedCount > 0) {
    return {
      count: trashedCount,
      description: `${trashedCount} ${trashedCount === 1 ? "item" : "items"}`,
    }
  }
  return null
}

/** Folder sidebar with profile menu, adapted from shadcn's sidebar-09 block. */
export function MailRail({
  folder,
  unreadCount,
  trashedCount,
  onSelectFolder,
}: MailRailProps) {
  const [copied, setCopied] = React.useState(false)
  const copyTimeout = React.useRef<number | null>(null)

  React.useEffect(
    () => () => {
      if (copyTimeout.current !== null) {
        window.clearTimeout(copyTimeout.current)
      }
    },
    []
  )

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      if (copyTimeout.current !== null) {
        window.clearTimeout(copyTimeout.current)
      }
      copyTimeout.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard access is unavailable in some contexts; keep the label unchanged.
    }
  }

  const githubUrl = MAIL_PLATFORMS.github.profileUrl

  return (
    <Sidebar
      collapsible="none"
      aria-label="Mail folders"
      className="w-[52px] shrink-0 items-center border-r border-sidebar-border bg-sidebar py-2 text-sidebar-foreground"
    >
      <TooltipProvider>
        <SidebarContent>
          <nav
            aria-label="Folders"
            className="flex w-full flex-1 flex-col items-center px-1.5"
          >
            <SidebarGroup className="p-0">
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {MAIL_FOLDERS.map((item) => {
                    const Icon = FOLDER_ICONS[item.id]
                    const active = folder === item.id
                    const badge = getFolderBadge(
                      item.id,
                      unreadCount,
                      trashedCount
                    )
                    const label = badge
                      ? `${item.label}, ${badge.description}`
                      : item.label

                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          type="button"
                          tooltip={{ children: item.label, hidden: false }}
                          isActive={active}
                          aria-label={label}
                          aria-current={active ? "page" : undefined}
                          onClick={() => onSelectFolder(item.id)}
                          className={cn(
                            "relative size-9 justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                            active &&
                              "data-active:bg-primary/10 data-active:text-primary data-active:hover:bg-primary/15 data-active:hover:text-primary"
                          )}
                        >
                          <Icon aria-hidden="true" className="size-4" />
                        </SidebarMenuButton>
                        {badge !== null && (
                          <SidebarMenuBadge
                            aria-hidden="true"
                            className="top-0! right-0! h-4 min-w-4 rounded-full bg-primary px-1 py-0 text-[10px] leading-none font-semibold text-primary-foreground! tabular-nums"
                          >
                            {badge.count}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </nav>
        </SidebarContent>

        <SidebarFooter className="items-center p-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <SidebarMenuButton
                      type="button"
                      size="lg"
                      aria-label="Profile menu"
                      className="size-8 justify-center rounded-full p-0 data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                    />
                  }
                >
                  <Avatar className="size-8">
                    <AvatarImage src={USER.avatarUrl} alt={USER.name} />
                    <AvatarFallback>{getInitials(USER.name)}</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="p-1.5 font-normal">
                      <div className="flex flex-col">
                        <span className="truncate text-sm font-medium">
                          {USER.name}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {CONTACT_EMAIL}
                        </span>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onSelectFolder("contact")}>
                    <UserRound aria-hidden="true" />
                    Contact
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleCopyEmail}>
                    {copied ? (
                      <Check aria-hidden="true" />
                    ) : (
                      <Copy aria-hidden="true" />
                    )}
                    {copied ? "Email copied" : "Copy email"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    render={
                      <a href={githubUrl} target="_blank" rel="noreferrer" />
                    }
                  >
                    <PlatformLogo platformId="github" className="size-4" />
                    GitHub
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </TooltipProvider>
    </Sidebar>
  )
}
