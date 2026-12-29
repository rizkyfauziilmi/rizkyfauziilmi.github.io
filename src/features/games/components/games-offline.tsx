import { Gamepad2, WifiOff } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { GAME_CATALOG } from "@/lib/games/catalog"
import { getWifiConnectionStatus } from "@/lib/system/network"
import { cn } from "@/lib/utils"
import { useSettingsStore } from "@/store/settings"

const STEAM_GAME_COUNT = GAME_CATALOG.filter(
  (game) => game.kind === "steam"
).length

const OFFLINE_TILES = [
  "from-rose/35 via-card to-sky/20",
  "from-sky/35 via-card to-mint/20",
  "from-violet/35 via-card to-rose/20",
  "from-mint/35 via-card to-violet/20",
  "from-sky/25 via-card to-violet/25",
  "from-rose/25 via-card to-mint/25",
] as const

/** Game Library-specific offline view shown while Wi-Fi is unavailable. */
export function GamesOffline() {
  const wifi = useSettingsStore((state) => state.wifi)
  const wifiNetworkId = useSettingsStore((state) => state.wifiNetworkId)

  return (
    <div className="relative flex h-full min-h-0 items-center justify-center overflow-hidden bg-background p-4 text-foreground sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,color-mix(in_oklab,var(--sky)_16%,transparent),transparent_46%),radial-gradient(circle_at_80%_80%,color-mix(in_oklab,var(--violet)_16%,transparent),transparent_48%)]"
      />
      <Card className="relative w-full max-w-lg border border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
        <CardContent className="flex flex-col gap-5">
          <div
            aria-hidden="true"
            className="relative overflow-hidden rounded-xl border border-border/60 bg-muted/40 p-4"
          >
            <div className="mb-3 flex items-center justify-between text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              <span>Game Library</span>
              <span>Offline</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {OFFLINE_TILES.map((tone, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex aspect-video items-center justify-center rounded-md border border-border/60 bg-linear-to-br",
                    tone
                  )}
                >
                  <Gamepad2 className="size-4 text-foreground/35" />
                </div>
              ))}
            </div>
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
                Local catalog · {GAME_CATALOG.length} entries
              </Badge>
            </div>
            <h2 className="font-heading text-xl font-medium tracking-tight sm:text-2xl">
              Game Library is offline
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Game Library stays closed while Wi-Fi is disconnected. Your{" "}
              {STEAM_GAME_COUNT} Steam favorites and Pocket Arcade mini games
              are saved locally—reconnect from Control Center to browse them
              again.
            </p>
          </div>

          <dl className="grid grid-cols-2 divide-x divide-border/60 rounded-xl border border-border/60 bg-background/55 py-3 text-center">
            <div className="flex flex-col gap-0.5 px-2">
              <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Steam favorites
              </dt>
              <dd className="font-heading text-lg font-medium tabular-nums">
                {STEAM_GAME_COUNT}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 px-2">
              <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Pocket Arcade
              </dt>
              <dd className="font-heading text-lg font-medium tabular-nums">
                {GAME_CATALOG.length - STEAM_GAME_COUNT}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
