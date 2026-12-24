import { renderToString } from "react-dom/server"
import { beforeEach, describe, expect, it } from "vitest"

import App from "@/App"
import { ThemeProvider } from "@/components/theme-provider"
import { useSessionStore } from "@/store/session"

describe("App", () => {
  beforeEach(() => {
    useSessionStore.setState({ screen: "desktop" })
  })

  it("renders the top bar and dock by default", () => {
    const html = renderToString(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    )

    expect(html).toContain('aria-label="Open calendar"')
    expect(html).toContain('aria-label="Workspace 1"')
    expect(html).toContain('aria-label="Dock"')
    expect(html).toContain('aria-label="Finder"')
    expect(html).toContain('aria-label="Browser"')
    expect(html).toContain('aria-label="Code"')
    expect(html).toContain('aria-label="Terminal"')
    expect(html).toContain('aria-label="Trash"')
    expect(html).not.toContain("lucide-zap")
    expect(html).not.toContain("August 2022")
    expect(html).not.toContain("5.18.14")
    expect(html).not.toContain("Knee Socks")
    expect(html).not.toContain("Screenshot Tool")
  })

  it("shows slashed icons for off wifi and bluetooth, and hides inactive extras", () => {
    const html = renderToString(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    )

    expect(html).toContain('class="lucide lucide-wifi size-3.5"')
    expect(html).toContain('class="lucide lucide-bluetooth-off size-3.5"')
    expect(html).toContain('class="lucide lucide-volume-2 size-3.5"')
    expect(html).not.toContain("lucide-plane")
    expect(html).not.toContain("lucide-moon-star")
    expect(html).not.toContain("lucide-coffee")
    expect(html).not.toContain("lucide-battery")
  })
})
