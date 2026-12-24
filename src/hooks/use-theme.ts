import * as React from "react"

import { ThemeProviderContext } from "@/components/theme-provider"

/** Returns the current theme and setter from `ThemeProvider`; throws outside the provider. */
export function useTheme() {
  const context = React.useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
