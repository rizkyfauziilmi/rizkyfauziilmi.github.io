import { AnimatePresence, motion } from "motion/react"

import { useSettingsStore } from "@/store/settings"

const DEFAULT_NIGHT_LIGHT_STRENGTH = 80

const NIGHT_LIGHT_TRANSITION = { duration: 0.8, ease: "easeOut" } as const

/** Clamps night-light strength to 0–100. */
export function clampNightLightStrength(strength: number) {
  return Math.min(100, Math.max(0, strength))
}

/** Warm multiply-blend overlay whose opacity follows the given strength. */
export function NightLightOverlay({
  strength = DEFAULT_NIGHT_LIGHT_STRENGTH,
}: {
  strength?: number
}) {
  const opacity = clampNightLightStrength(strength) / 100

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      exit={{ opacity: 0 }}
      transition={NIGHT_LIGHT_TRANSITION}
      aria-hidden="true"
      data-slot="night-light"
      className="pointer-events-none fixed inset-0 z-[200] bg-[#ff7a18]/45 mix-blend-multiply"
    />
  )
}

/** Animated night-light overlay controlled by the persisted setting. */
export function NightLight({
  strength = DEFAULT_NIGHT_LIGHT_STRENGTH,
}: {
  strength?: number
}) {
  const nightLight = useSettingsStore((state) => state.nightLight)

  return (
    <AnimatePresence>
      {nightLight ? (
        <NightLightOverlay key="night-light" strength={strength} />
      ) : null}
    </AnimatePresence>
  )
}
