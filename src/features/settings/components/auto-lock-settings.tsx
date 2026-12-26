import { Toggle } from "@/components/ui/toggle"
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
      <div
        role="group"
        aria-labelledby="auto-lock-heading"
        className="flex flex-wrap gap-1.5"
      >
        {AUTO_LOCK_MINUTES_OPTIONS.map((minutes) => (
          <Toggle
            key={minutes}
            variant="outline"
            size="sm"
            pressed={autoLockMinutes === minutes}
            onPressedChange={() => setAutoLockMinutes(minutes)}
            aria-label={`${minutes} minutes`}
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            {minutes} min
          </Toggle>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Changing the duration resets the idle timer from your latest activity.
      </p>
    </SettingsSection>
  )
}
