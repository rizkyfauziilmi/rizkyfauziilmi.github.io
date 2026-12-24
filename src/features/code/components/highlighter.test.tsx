import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import {
  highlightCode,
  loadHighlighter,
} from "@/features/code/components/highlighter"

describe("highlighter", () => {
  it("loads every workspace language and rejects unknown ones", async () => {
    for (const language of ["json", "yaml", "markdown", "typescript"]) {
      expect(await loadHighlighter(language)).not.toBeNull()
    }

    expect(await loadHighlighter("not-a-language")).toBeNull()
    expect(await highlightCode("text", "not-a-language")).toBeNull()
  })

  it("returns styled token spans for source code", async () => {
    const json = await highlightCode('{"name": "React", "years": 4}', "json")
    const yaml = await highlightCode(
      'skills:\n  - name: "React"\n    level: "advanced"',
      "yaml"
    )

    const jsonHtml = renderToStaticMarkup(<>{json?.[0]}</>)
    const yamlHtml = renderToStaticMarkup(<>{yaml?.[0]}</>)

    expect(jsonHtml).toContain("<span")
    expect(jsonHtml).toContain("style=")
    expect(jsonHtml).toContain("React")
    expect(yamlHtml).toContain("<span")
    expect(yamlHtml).toContain("skills")
    expect(yaml?.length).toBe(3)
  })
})
