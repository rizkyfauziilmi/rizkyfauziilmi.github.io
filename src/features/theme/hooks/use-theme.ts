import * as React from "react"

import { ThemeProviderContext } from "@/features/theme/theme-context"

/** Returns the current theme and setter from `ThemeProvider`; throws outside the provider. */
export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
