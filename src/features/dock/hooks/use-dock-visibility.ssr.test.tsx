import { renderToStaticMarkup } from "react-dom/server"

import { useDockVisibility } from "@/features/dock/hooks/use-dock-visibility"

const bounds = { left: 0, top: 0, width: 1280, height: 720 }

function DockProbe() {
  const { hidden } = useDockVisibility({}, bounds)
  return <span>{String(hidden)}</span>
}

describe("useDockVisibility on the server", () => {
  it("uses fallback viewport dimensions without browser APIs", () => {
    const html = renderToStaticMarkup(<DockProbe />)
    expect(html).toContain("false")
  })
})
