import { WifiOff } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { READING_BOOKS } from "@/lib/library/books"
import { getLibraryStats } from "@/lib/library/library"
import { getWifiConnectionStatus } from "@/lib/system/network"
import { cn } from "@/lib/utils"
import { useSettingsStore } from "@/store/settings"

const LIBRARY_STATS = getLibraryStats(READING_BOOKS)

const BOOK_SPINES = [
  { height: "h-24", tone: "border-rose/45 bg-rose/30" },
  { height: "h-32", tone: "border-sky/45 bg-sky/30" },
  { height: "h-20", tone: "border-violet/45 bg-violet/30" },
  { height: "h-28", tone: "border-mint/45 bg-mint/30" },
  { height: "h-16", tone: "border-rose/40 bg-rose/20" },
  { height: "h-28", tone: "border-sky/40 bg-sky/25" },
  { height: "h-24", tone: "border-violet/40 bg-violet/25" },
  { height: "h-32", tone: "border-mint/40 bg-mint/25" },
  { height: "h-20", tone: "border-foreground/20 bg-foreground/10" },
] as const

/** Library-specific offline view shown when Wi-Fi is required but unavailable. */
export function LibraryOffline() {
  const wifi = useSettingsStore((state) => state.wifi)
  const wifiNetworkId = useSettingsStore((state) => state.wifiNetworkId)

  return (
    <div className="relative flex h-full min-h-0 items-center justify-center overflow-hidden bg-background p-4 text-foreground sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,color-mix(in_oklab,var(--rose)_14%,transparent),transparent_45%),radial-gradient(circle_at_82%_78%,color-mix(in_oklab,var(--mint)_16%,transparent),transparent_48%)]"
      />
      <Card className="relative w-full max-w-xl border border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
        <CardContent className="flex flex-col gap-6">
          <div
            aria-hidden="true"
            className="relative rounded-xl border border-border/60 bg-muted/40 px-5 pt-9 pb-3"
          >
            <span className="absolute top-2.5 right-3 rounded-full border border-rose/30 bg-card/80 px-2 py-0.5 text-[10px] font-medium tracking-wide text-rose uppercase">
              Stacks closed
            </span>
            <div className="flex items-end justify-center gap-1.5 sm:gap-2">
              {BOOK_SPINES.map((spine, index) => (
                <span
                  key={index}
                  className={cn(
                    "flex w-5 flex-col items-center rounded-t-sm border px-1 py-2 shadow-sm sm:w-6",
                    spine.height,
                    spine.tone
                  )}
                >
                  <span className="h-1 w-full rounded-full bg-foreground/20" />
                  <span className="mt-auto h-1.5 w-full rounded-full bg-foreground/15" />
                </span>
              ))}
            </div>
            <div className="mt-0.5 h-2.5 rounded-sm bg-gradient-to-b from-foreground/25 to-foreground/45" />
            <div className="mx-auto mt-2 h-1.5 w-2/3 rounded-full bg-foreground/10" />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1.5 text-muted-foreground"
              >
                <WifiOff aria-hidden="true" className="size-3 text-rose" />
                {getWifiConnectionStatus({ wifi, wifiNetworkId })}
              </Badge>
              <Badge variant="secondary">
                Local shelf · {LIBRARY_STATS.total} books
              </Badge>
            </div>
            <h2 className="font-heading text-xl font-medium tracking-tight sm:text-2xl">
              The stacks are closed for now
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
              The reading room needs Wi-Fi to fetch covers, synopsis, and
              reviews. Your {LIBRARY_STATS.total} books stay safely on the local
              shelf—reconnect from Control Center to keep browsing.
            </p>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-border/60 rounded-xl border border-border/60 bg-background/55 py-3 text-center">
            <div className="flex flex-col gap-0.5 px-2">
              <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Finished
              </dt>
              <dd className="font-heading text-lg font-medium tabular-nums">
                {LIBRARY_STATS.finished}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 px-2">
              <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Reading
              </dt>
              <dd className="font-heading text-lg font-medium tabular-nums">
                {LIBRARY_STATS.reading}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 px-2">
              <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                On shelf
              </dt>
              <dd className="font-heading text-lg font-medium tabular-nums">
                {LIBRARY_STATS.total}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
