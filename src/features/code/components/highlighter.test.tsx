// @vitest-environment jsdom
import { render } from "@testing-library/react"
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

    const jsonView = render(<>{json?.[0]}</>)
    const yamlView = render(<>{yaml?.[0]}</>)

    expect(jsonView.container.querySelector("span")).not.toBeNull()
    expect(jsonView.container.querySelector("span[style]")).not.toBeNull()
    expect(jsonView.container.textContent).toContain("React")
    expect(yamlView.container.querySelector("span")).not.toBeNull()
    expect(yamlView.container.textContent).toContain("skills")
    expect(yaml?.length).toBe(3)
  })
})
