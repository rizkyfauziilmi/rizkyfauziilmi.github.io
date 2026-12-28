import { SolarLocationStatus } from "@/components/solar-location-status"
import { Switch } from "@/components/ui/switch"

type AutoThemeSectionProps = {
  checked: boolean
  locating: boolean
  error: string | null
  onCheckedChange: (checked: boolean) => void
}

/** Automatic sunrise-to-sunset theme switch and shared location status. */
export function AutoThemeSection({
  checked,
  locating,
  error,
  onCheckedChange,
}: AutoThemeSectionProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs font-medium">Automatic</h3>
          <p className="text-xs text-muted-foreground">
            Use Light from sunrise to sunset and Dark at night.
          </p>
        </div>
        <Switch
          checked={checked}
          disabled={locating}
          onCheckedChange={onCheckedChange}
          aria-label="Automatic theme"
        />
      </div>
      <SolarLocationStatus active={checked} locating={locating} error={error} />
    </div>
  )
}
