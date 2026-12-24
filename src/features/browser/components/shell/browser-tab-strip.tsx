import * as React from "react"
import {
  FileQuestion,
  House,
  Pin,
  PinOff,
  Plus,
  Search,
  ShieldOff,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Item } from "@/components/ui/item"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { SiteMark } from "@/features/browser/components/shared/site-mark"
import {
  getPageTitle,
  resolveBrowserUrl,
  type BrowserPage,
} from "@/lib/browser/browser"
import { cn } from "@/lib/utils"
import { useBrowserStore, type BrowserSession } from "@/store/browser"

type BrowserTabStripProps = {
  windowId: string
  session: BrowserSession
}

function TabIcon({ page }: { page: BrowserPage }) {
  if (page.kind === "site") {
    return (
      <SiteMark mark={page.site.mark} accent={page.site.accent} size="xs" />
    )
  }
  if (page.kind === "search") {
    return <Search className="size-3.5 text-muted-foreground" />
  }
  if (page.kind === "blocked") {
    return <ShieldOff className="size-3.5 text-rose" />
  }
  if (page.kind === "not-found") {
    return <FileQuestion className="size-3.5 text-muted-foreground" />
  }
  return <House className="size-3.5 text-muted-foreground" />
}

/** Scrollable tab strip with select, pin, close, and new-tab controls. */
export function BrowserTabStrip({ windowId, session }: BrowserTabStripProps) {
  const addTab = useBrowserStore((state) => state.addTab)
  const closeTab = useBrowserStore((state) => state.closeTab)
  const selectTab = useBrowserStore((state) => state.selectTab)
  const togglePin = useBrowserStore((state) => state.togglePin)
  const activeRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [session.activeTabId])

  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border/70 bg-inset px-1.5 py-1">
      <ScrollArea className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          {session.tabs.map((tab) => {
            const active = tab.id === session.activeTabId
            const target = resolveBrowserUrl(tab.url)
            const title = getPageTitle(target.page)
            const canClose = !tab.pinned && session.tabs.length > 1
            const controlsVisibility = active
              ? "opacity-100"
              : "opacity-0 group-hover/tab:opacity-100 group-focus-within/tab:opacity-100"

            return (
              <Item
                key={tab.id}
                size="xs"
                className={cn(
                  "group/tab flex h-8 w-auto shrink-0 flex-nowrap items-center gap-0 rounded-lg border p-0 transition-colors",
                  active
                    ? "border-border bg-card text-foreground shadow-sm"
                    : "border-transparent text-muted-foreground hover:bg-tile/70 hover:text-foreground"
                )}
              >
                <Button
                  ref={active ? activeRef : undefined}
                  type="button"
                  variant="ghost"
                  size="auto"
                  aria-label={title}
                  aria-current={active ? "page" : undefined}
                  title={title}
                  onClick={() => selectTab(windowId, tab.id)}
                  className={cn(
                    "h-8 gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-transparent",
                    tab.pinned
                      ? "w-8 justify-center px-0"
                      : "max-w-44 min-w-0 justify-start"
                  )}
                >
                  <TabIcon page={target.page} />
                  {!tab.pinned && (
                    <span className="min-w-0 truncate">{title}</span>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  shape="circle"
                  aria-label={tab.pinned ? `Unpin ${title}` : `Pin ${title}`}
                  title={tab.pinned ? "Unpin tab" : "Pin tab"}
                  onClick={() => togglePin(windowId, tab.id)}
                  className={cn(
                    "shrink-0 text-muted-foreground transition-opacity",
                    tab.pinned
                      ? "mr-0.5 size-5 opacity-0 group-focus-within/tab:opacity-100 group-hover/tab:opacity-100"
                      : controlsVisibility
                  )}
                >
                  {tab.pinned ? <PinOff /> : <Pin />}
                </Button>

                {canClose && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    shape="circle"
                    aria-label={`Close ${title}`}
                    title="Close tab"
                    onClick={() => closeTab(windowId, tab.id)}
                    className={cn(
                      "mr-0.5 shrink-0 text-muted-foreground transition-opacity",
                      controlsVisibility
                    )}
                  >
                    <X />
                  </Button>
                )}
              </Item>
            )
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        shape="circle"
        aria-label="New tab"
        title="New tab"
        onClick={() => addTab(windowId)}
        className="shrink-0 text-muted-foreground"
      >
        <Plus />
      </Button>
    </div>
  )
}
