import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { MarkdownPreview } from "@/components/markdown-preview"

function noop() {}

describe("MarkdownPreview", () => {
  it("sanitizes raw HTML and unsafe links, and opens external links safely", () => {
    const html = renderToString(
      <MarkdownPreview
        markdown={[
          "# Hello",
          "",
          "<script>alert(1)</script>",
          "",
          "<img src=x onerror=alert(1)>",
          "",
          "[bad](javascript:alert(1))",
          "",
          "[GitHub](https://github.com/rizkyfauziilmi)",
          "",
          "| Name | Level |",
          "| --- | --- |",
          "| React | advanced |",
          "",
          "- [x] Task done",
        ].join("\n")}
      />
    )

    expect(html).toContain('id="hello"')
    expect(html).toContain(">Hello</h1>")
    expect(html).not.toContain("<script")
    expect(html).not.toContain("javascript:")
    expect(html).not.toContain("onerror")
    expect(html).toContain('data-slot="table"')
    expect(html).toContain("React")
    expect(html).toContain('data-slot="checkbox"')
    expect(html).toContain('href="https://github.com/rizkyfauziilmi"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noreferrer"')
    expect(html).toContain("opens in a new tab")
  })

  it("resolves URLs and routes links through onNavigate for project READMEs", () => {
    const html = renderToString(
      <MarkdownPreview
        markdown={[
          "# Hello",
          "",
          '<p align="center">Centered</p>',
          "",
          "[Docs](guide.md)",
          "",
          "![Shot](docs/shot.png)",
        ].join("\n")}
        onNavigate={noop}
        resolveUrl={(url) => `https://example.com/repo/HEAD/${url}`}
        assetPrefix="https://example.com/repo/"
      />
    )

    expect(html).toContain('id="hello"')
    expect(html).toContain("text-center")
    expect(html).toContain('data-slot="button"')
    expect(html).not.toContain("<a ")
    expect(html).toContain('src="https://example.com/repo/HEAD/docs/shot.png"')
  })
})
