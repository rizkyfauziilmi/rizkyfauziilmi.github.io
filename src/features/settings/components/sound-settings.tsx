import { SettingSlider } from "@/features/settings/components/setting-slider"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

function SystemVolumeControl() {
  const volume = useSettingsStore((state) => state.volume)
  const setVolume = useSettingsStore((state) => state.setVolume)

  return (
    <SettingSlider
      label="System volume"
      value={volume}
      onChange={setVolume}
      description="Controls desktop audio. Music combines this with its player volume."
    />
  )
}

function MusicPlayerVolumeControl() {
  const playerVolume = useMusicStore((state) => state.playerVolume)
  const setPlayerVolume = useMusicStore((state) => state.setPlayerVolume)

  return (
    <SettingSlider
      label="Music player volume"
      value={playerVolume}
      onChange={setPlayerVolume}
      description="Adjusts Music independently while a Music session is active."
    />
  )
}

/** Sound settings: always shows system volume and reveals Music volume when active. */
export function SoundSettings() {
  const musicActive = useMusicStore((state) => state.active)

  return (
    <SettingsSection
      id="sound"
      title="Sound"
      description="Adjust audio output levels."
    >
      <SystemVolumeControl />
      {musicActive ? <MusicPlayerVolumeControl /> : null}
    </SettingsSection>
  )
}
