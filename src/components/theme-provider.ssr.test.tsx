import { renderToStaticMarkup } from "react-dom/server"

import { ThemeProvider } from "@/components/theme-provider"
import { useTheme } from "@/hooks/use-theme"

function ThemeProbe() {
  const { theme, resolvedTheme } = useTheme()
  return <span>{`${theme}:${resolvedTheme}`}</span>
}

describe("ThemeProvider on the server", () => {
  it("falls back to the default theme without browser APIs", () => {
    const html = renderToStaticMarkup(
      <ThemeProvider defaultTheme="dark">
        <ThemeProbe />
      </ThemeProvider>
    )

    expect(html).toContain("dark:dark")
  })

  it("uses the light system fallback in a system theme default", () => {
    const html = renderToStaticMarkup(
      <ThemeProvider defaultTheme="system">
        <ThemeProbe />
      </ThemeProvider>
    )

    expect(html).toContain("system:light")
  })
})
