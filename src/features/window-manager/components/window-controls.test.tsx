import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { WindowControls } from "@/features/window-manager/components/window-controls"

const noop = () => {}

describe("WindowControls", () => {
  it("renders shadcn buttons with accessible window control labels", () => {
    const html = renderToString(
      <WindowControls
        maximized={false}
        onMinimize={noop}
        onMaximize={noop}
        onClose={noop}
      />
    )

    expect(html.match(/data-slot="button"/g)).toHaveLength(3)
    expect(html.match(/data-window-control/g)).toHaveLength(3)
    expect(html).toContain('aria-label="Minimize"')
    expect(html).toContain('aria-label="Maximize"')
    expect(html).toContain('aria-label="Close"')
    expect(html).not.toContain('aria-label="Restore"')
  })

  it("shows restore when maximized", () => {
    const html = renderToString(
      <WindowControls
        maximized
        onMinimize={noop}
        onMaximize={noop}
        onClose={noop}
      />
    )

    expect(html).toContain('aria-label="Restore"')
    expect(html).not.toContain('aria-label="Maximize"')
  })
})
