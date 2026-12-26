import { ScrollArea } from "@/components/ui/scroll-area"
import { NightLightSettings } from "@/features/settings/components/night-light-settings"
import { SettingSlider } from "@/features/settings/components/setting-slider"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { SoundSettings } from "@/features/settings/components/sound-settings"
import { useSettingsStore } from "@/store/settings"

function BrightnessSettings() {
  const brightness = useSettingsStore((state) => state.brightness)
  const setBrightness = useSettingsStore((state) => state.setBrightness)

  return (
    <SettingsSection
      id="brightness"
      title="Brightness"
      description="Dim the desktop without changing system volume."
    >
      <SettingSlider
        label="Brightness"
        value={brightness}
        onChange={setBrightness}
      />
    </SettingsSection>
  )
}

/** Display settings (brightness, night light) and sound output controls. */
export function DisplaySoundPage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">
            Display & Sound
          </h1>
          <p className="text-sm text-muted-foreground">
            Adjust brightness, night light, and audio output.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <BrightnessSettings />
          <NightLightSettings />
          <SoundSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
