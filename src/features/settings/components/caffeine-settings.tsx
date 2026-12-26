import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useSettingsStore } from "@/store/settings"

/** Caffeine toggle that keeps the desktop awake and pauses auto-lock. */
export function CaffeineSettings() {
  const caffeine = useSettingsStore((state) => state.caffeine)
  const toggle = useSettingsStore((state) => state.toggle)

  return (
    <SettingsSection
      id="caffeine"
      title="Caffeine"
      description="Keep the desktop awake and pause auto-lock while active."
      action={
        <Switch
          checked={caffeine}
          onCheckedChange={() => toggle("caffeine")}
          aria-label="Caffeine"
        />
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {caffeine ? <Badge variant="secondary">Auto-lock paused</Badge> : null}
        <p className="text-xs text-muted-foreground">
          Turning Caffeine off starts the idle timer over from the beginning.
        </p>
      </div>
    </SettingsSection>
  )
}
