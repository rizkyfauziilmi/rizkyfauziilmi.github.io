import { renderToStaticMarkup } from "react-dom/server"

import { useSyntheticLoad } from "@/features/browser/hooks/use-synthetic-load"

function LoadProbe() {
  const loading = useSyntheticLoad("page", 100, () => {})
  return <span>{String(loading)}</span>
}

describe("useSyntheticLoad on the server", () => {
  it("skips delayed loading when no window API exists", () => {
    const html = renderToStaticMarkup(<LoadProbe />)
    expect(html).toContain("false")
  })
})
