import { Power } from "lucide-react"

/** Full-screen status shown while the site attempts to close the tab. */
export function ShutdownScreen() {
  return (
    <div
      role="status"
      aria-label="Shutting down"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black text-white"
    >
      <Power className="size-8 opacity-70" />
      <p className="text-sm text-white/70">Shutting down…</p>
    </div>
  )
}
