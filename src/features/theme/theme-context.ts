import * as React from "react"

import type { Theme } from "@/lib/system/theme"

/** Theme preference and setter shared by the theme provider and consumers. */
export type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

/** Undefined outside `ThemeProvider` so `useTheme` can throw a helpful error. */
export const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)
