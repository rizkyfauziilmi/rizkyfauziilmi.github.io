import { useSettingsStore } from "@/store/settings"

const MAX_BRIGHTNESS_DIM = 0.75

export function clampBrightness(value: number) {
  return Math.min(100, Math.max(0, value))
}

export function getBrightnessDim(value: number) {
  return ((100 - clampBrightness(value)) / 100) * MAX_BRIGHTNESS_DIM
}

export function BrightnessOverlay({
  brightness = 62,
}: {
  brightness?: number
}) {
  const dim = getBrightnessDim(brightness)

  if (dim === 0) return null

  return (
    <div
      aria-hidden="true"
      data-slot="brightness"
      style={{ opacity: dim }}
      className="pointer-events-none fixed inset-0 z-[210] bg-black"
    />
  )
}

export function Brightness() {
  const brightness = useSettingsStore((state) => state.brightness)
  return <BrightnessOverlay brightness={brightness} />
}
