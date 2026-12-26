import { AnimatePresence, motion } from "motion/react"

import {
  DEFAULT_NIGHT_LIGHT_STRENGTH,
  DEFAULT_NIGHT_LIGHT_TEMPERATURE,
  getNightLightColor,
  getNightLightOpacity,
} from "@/lib/system/night-light"
import { useSettingsStore } from "@/store/settings"

const NIGHT_LIGHT_TRANSITION = { duration: 0.8, ease: "easeOut" } as const

/** Multiply-blend overlay whose opacity and color follow the settings. */
export function NightLightOverlay({
  strength = DEFAULT_NIGHT_LIGHT_STRENGTH,
  temperature = DEFAULT_NIGHT_LIGHT_TEMPERATURE,
}: {
  strength?: number
  temperature?: number
}) {
  const opacity = getNightLightOpacity(strength)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      exit={{ opacity: 0 }}
      transition={NIGHT_LIGHT_TRANSITION}
      aria-hidden="true"
      data-slot="night-light"
      style={{ backgroundColor: getNightLightColor(temperature) }}
      className="pointer-events-none fixed inset-0 z-[200] mix-blend-multiply"
    />
  )
}

/** Animated night-light overlay controlled by the persisted settings. */
export function NightLight() {
  const nightLight = useSettingsStore((state) => state.nightLight)
  const strength = useSettingsStore((state) => state.nightLightStrength)
  const temperature = useSettingsStore((state) => state.nightLightTemperature)

  return (
    <AnimatePresence>
      {nightLight ? (
        <NightLightOverlay
          key="night-light"
          strength={strength}
          temperature={temperature}
        />
      ) : null}
    </AnimatePresence>
  )
}
