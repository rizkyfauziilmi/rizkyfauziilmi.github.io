import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import App from "@/App"

describe("App", () => {
  it("renders only the top bar by default", () => {
    const html = renderToString(<App />)

    expect(html).toContain('aria-label="Open calendar"')
    expect(html).toContain('aria-label="Workspace 1"')
    expect(html).not.toContain("lucide-zap")
    expect(html).not.toContain("August 2022")
    expect(html).not.toContain("5.18.14")
    expect(html).not.toContain("Knee Socks")
    expect(html).not.toContain("Screenshot Tool")
  })
})
