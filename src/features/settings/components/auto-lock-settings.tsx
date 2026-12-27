import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { AUTO_LOCK_MINUTES_OPTIONS } from "@/lib/session/session"
import { useSettingsStore } from "@/store/settings"

/** Auto-lock idle timeout picker with fixed minute presets. */
export function AutoLockSettings() {
  const autoLockMinutes = useSettingsStore((state) => state.autoLockMinutes)
  const setAutoLockMinutes = useSettingsStore(
    (state) => state.setAutoLockMinutes
  )

  return (
    <SettingsSection
      id="auto-lock"
      title="Auto-lock"
      description="Lock the desktop after a period without activity. Caffeine pauses auto-lock while active."
    >
      <ToggleGroup
        aria-labelledby="auto-lock-heading"
        value={[String(autoLockMinutes)]}
        onValueChange={(values) => {
          const next = AUTO_LOCK_MINUTES_OPTIONS.find(
            (minutes) => String(minutes) === values[0]
          )
          if (next !== undefined && next !== autoLockMinutes) {
            setAutoLockMinutes(next)
          }
        }}
        className="flex-wrap gap-1.5"
      >
        {AUTO_LOCK_MINUTES_OPTIONS.map((minutes) => (
          <ToggleGroupItem
            key={minutes}
            value={String(minutes)}
            variant="outline"
            size="sm"
            aria-label={`${minutes} minutes`}
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            {minutes} min
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-xs text-muted-foreground">
        Changing the duration resets the idle timer from your latest activity.
      </p>
    </SettingsSection>
  )
}
