import * as React from "react"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { MusicBrowse } from "@/features/music/components/music-browse"
import { MusicPlayerBar } from "@/features/music/components/music-player-bar"
import { MusicQueuePanel } from "@/features/music/components/music-queue-panel"
import { MusicSidePanel } from "@/features/music/components/music-side-panel"
import { useMusicCompactLayout } from "@/features/music/hooks/use-music-compact-layout"
import { useMusicStore } from "@/store/music"

function MusicWorkspace({ compact }: { compact: boolean }) {
  const [queueOpen, setQueueOpen] = React.useState(false)

  const toggleQueue = React.useCallback(() => {
    setQueueOpen((open) => !open)
  }, [])

  const closeQueue = React.useCallback(() => {
    setQueueOpen(false)
  }, [])

  return (
    <>
      <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-background text-foreground">
        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1">
            <MusicBrowse />
          </div>
          {!compact && queueOpen && <MusicSidePanel onClose={closeQueue} />}
        </div>
        <MusicPlayerBar
          compact={compact}
          queueOpen={queueOpen}
          onToggleQueue={toggleQueue}
        />
      </div>

      <Sheet
        open={compact && queueOpen}
        onOpenChange={(open) => setQueueOpen(open)}
      >
        <SheetContent
          id="music-queue-sidebar"
          side="right"
          showCloseButton={false}
          className="w-[min(22rem,100vw)] max-w-[calc(100vw-1rem)] gap-0 p-0 sm:max-w-sm"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Queue</SheetTitle>
            <SheetDescription>Playback queue</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-hidden">
            <MusicQueuePanel onClose={closeQueue} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

/**
 * Music window with a searchable track list as the main view, a global media
 * player fixed to the footer, and a queue sidebar toggled from the player that
 * becomes a right-side sheet on compact windows.
 */
export function MusicApp() {
  const { containerRef, compact } = useMusicCompactLayout()
  React.useEffect(() => {
    useMusicStore.getState().activate()
  }, [])
  return (
    <div ref={containerRef} className="@container/music h-full min-h-0 w-full">
      {/* Remounting resets transient queue state when crossing the compact
          breakpoint while keeping all persisted stores intact. */}
      <MusicWorkspace key={compact ? "compact" : "wide"} compact={compact} />
    </div>
  )
}
