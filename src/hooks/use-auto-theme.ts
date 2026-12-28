import * as React from "react"

import { useSolarLocationRequest } from "@/hooks/use-solar-location-request"
import { useTheme } from "@/hooks/use-theme"
import type { ResolvedTheme } from "@/lib/system/theme"

/**
 * Theme selection plus the Automatic (sunrise-to-sunset) switch shared by
 * Settings and onboarding. Manual selection cancels any pending location request.
 */
export function useAutoTheme() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const { locating, error, cancel, requestLocation } = useSolarLocationRequest()
  const autoTheme = theme === "sunrise-to-sunset"

  const selectTheme = React.useCallback(
    (nextTheme: ResolvedTheme) => {
      cancel()
      setTheme(nextTheme)
    },
    [cancel, setTheme]
  )

  const setAutoTheme = React.useCallback(
    async (enabled: boolean) => {
      cancel()
      if (!enabled) {
        setTheme(resolvedTheme)
        return
      }
      const nextLocation = await requestLocation()
      if (nextLocation) setTheme("sunrise-to-sunset")
    },
    [cancel, requestLocation, resolvedTheme, setTheme]
  )

  return {
    theme,
    resolvedTheme,
    setTheme,
    autoTheme,
    locating,
    locationError: error,
    selectTheme,
    setAutoTheme,
  }
}
