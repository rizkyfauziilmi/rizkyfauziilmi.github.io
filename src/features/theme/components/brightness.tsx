import { useSettingsStore } from "@/store/settings"

const MAX_BRIGHTNESS_DIM = 0.75

/** Clamps a brightness percentage to 0–100. */
export function clampBrightness(value: number) {
  return Math.min(100, Math.max(0, value))
}

/** Maps brightness 0–100 to the black overlay opacity (up to 0.75 at 0). */
export function getBrightnessDim(value: number) {
  return ((100 - clampBrightness(value)) / 100) * MAX_BRIGHTNESS_DIM
}

/** Pure brightness dimming overlay; renders nothing at full brightness. */
export function BrightnessOverlay({
  brightness = 100,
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

/** Brightness overlay bound to the persisted settings store. */
export function Brightness() {
  const brightness = useSettingsStore((state) => state.brightness)
  return <BrightnessOverlay brightness={brightness} />
}
