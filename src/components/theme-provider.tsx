import * as React from "react"

import { useScheduleState } from "@/hooks/use-schedule-state"
import { getSolarPhase } from "@/lib/system/solar"
import {
  COLOR_SCHEME_QUERY,
  disableTransitionsTemporarily,
  getSystemTheme,
  isTheme,
  type ResolvedTheme,
  type Theme,
} from "@/lib/system/theme"
import { notifyThemeAction } from "@/lib/system/theme-action"
import { getClockNow } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"

/** Theme preference, resolved theme, and setter shared by the provider and consumers. */
export type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
}

function resolveTheme(
  theme: Theme,
  systemTheme: ResolvedTheme,
  daytime: boolean | null
): ResolvedTheme {
  const autoTheme = theme === "sunrise-to-sunset"
  if (theme === "system" || (autoTheme && daytime === null)) return systemTheme
  return theme === "dark" || (autoTheme && daytime === false) ? "dark" : "light"
}

/** Undefined outside `ThemeProvider` so `useTheme` can throw a helpful error. */
export const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
  disableTransitionOnChange?: boolean
}

/**
 * Provides theme state, persists the preference to localStorage, applies the
 * resolved `.light`/`.dark` class, and follows OS scheme changes in `system`
 * mode. The `sunrise-to-sunset` preference resolves Light during the day and
 * Dark at night from the shared location and OS clock, falling back to
 * `system` when solar times are unavailable. Also syncs preferences changed
 * in other tabs via the storage event.
 */
export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "theme",
  disableTransitionOnChange = true,
  ...props
}: ThemeProviderProps) {
  const [theme, setThemeState] = React.useState<Theme>(() => {
    if (typeof window === "undefined") {
      return defaultTheme
    }

    const storedTheme = window.localStorage.getItem(storageKey)
    if (isTheme(storedTheme)) {
      return storedTheme
    }

    return defaultTheme
  })
  const [systemTheme, setSystemTheme] = React.useState<ResolvedTheme>(() =>
    typeof window === "undefined" ? "light" : getSystemTheme()
  )
  const solarLocation = useSettingsStore((state) => state.solarLocation)
  const resolveSolarTheme = React.useCallback(
    (now: Date) => {
      if (!solarLocation) return null
      const solar = getSolarPhase(now, solarLocation)
      return solar
        ? {
            active: solar.phase === "day",
            nextTransition: solar.nextTransition,
          }
        : null
    },
    [solarLocation]
  )
  const daytime = useScheduleState(
    theme === "sunrise-to-sunset",
    resolveSolarTheme
  )

  const resolvedTheme = resolveTheme(theme, systemTheme, daytime)

  const setTheme = React.useCallback(
    (nextTheme: Theme) => {
      const nextDaytime =
        nextTheme === "sunrise-to-sunset"
          ? theme === "sunrise-to-sunset"
            ? daytime
            : (resolveSolarTheme(new Date(getClockNow()))?.active ?? null)
          : null
      const nextResolvedTheme = resolveTheme(
        nextTheme,
        systemTheme,
        nextDaytime
      )
      localStorage.setItem(storageKey, nextTheme)
      setThemeState(nextTheme)
      if (nextResolvedTheme !== resolvedTheme) {
        notifyThemeAction(nextResolvedTheme)
      }
    },
    [storageKey, systemTheme, theme, daytime, resolvedTheme, resolveSolarTheme]
  )

  const applyResolvedTheme = React.useCallback(
    (nextResolvedTheme: ResolvedTheme) => {
      const root = document.documentElement
      const restoreTransitions = disableTransitionOnChange
        ? disableTransitionsTemporarily()
        : null

      root.classList.remove("light", "dark")
      root.classList.add(nextResolvedTheme)

      if (restoreTransitions) {
        restoreTransitions()
      }
    },
    [disableTransitionOnChange]
  )

  React.useEffect(() => {
    applyResolvedTheme(resolvedTheme)
  }, [resolvedTheme, applyResolvedTheme])

  React.useEffect(() => {
    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => {
      setSystemTheme(getSystemTheme())
    }

    mediaQuery.addEventListener("change", handleChange)

    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [])

  React.useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      // Ignore session/local storage writes from other sources.
      if (event.storageArea !== localStorage) {
        return
      }

      if (event.key !== storageKey) {
        return
      }

      if (isTheme(event.newValue)) {
        setThemeState(event.newValue)
        return
      }

      setThemeState(defaultTheme)
    }

    window.addEventListener("storage", handleStorageChange)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
    }
  }, [defaultTheme, storageKey])

  const value = React.useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme, setTheme]
  )

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}
