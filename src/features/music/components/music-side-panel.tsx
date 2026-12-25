import { MusicQueuePanel } from "@/features/music/components/music-queue-panel"

type MusicSidePanelProps = {
  onClose: () => void
}

/** Toggleable right-hand queue sidebar on wide Music windows. */
export function MusicSidePanel({ onClose }: MusicSidePanelProps) {
  return (
    <aside
      id="music-queue-sidebar"
      aria-label="Queue"
      className="flex w-72 shrink-0 flex-col border-l border-border bg-background"
    >
      <MusicQueuePanel onClose={onClose} />
    </aside>
  )
}
