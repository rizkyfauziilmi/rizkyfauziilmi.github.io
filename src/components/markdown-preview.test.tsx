// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { MarkdownPreview } from "@/components/markdown-preview"

function noop() {}

describe("MarkdownPreview", () => {
  it("sanitizes raw HTML and unsafe links, and opens external links safely", () => {
    const { container } = render(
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

    expect(
      screen.getByRole("heading", { level: 1, name: "Hello" })
    ).toHaveAttribute("id", "hello")
    expect(container.querySelector("script")).toBeNull()
    expect(container.innerHTML).not.toContain("javascript:")
    expect(container.innerHTML).not.toContain("onerror")
    expect(screen.getByRole("table")).toHaveAttribute("data-slot", "table")
    expect(screen.getByRole("cell", { name: "React" })).toBeInTheDocument()
    expect(screen.getByRole("checkbox")).toHaveAttribute(
      "data-slot",
      "checkbox"
    )

    const github = screen.getByRole("button", { name: /GitHub/ })
    expect(github.tagName).toBe("A")
    expect(github).toHaveAttribute("href", "https://github.com/rizkyfauziilmi")
    expect(github).toHaveAttribute("target", "_blank")
    expect(github).toHaveAttribute("rel", "noreferrer")
    expect(github).toHaveAccessibleName(/GitHub.*opens in a new tab/)
  })

  it("resolves URLs and routes links through onNavigate for project READMEs", () => {
    const { container } = render(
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

    expect(
      screen.getByRole("heading", { level: 1, name: "Hello" })
    ).toHaveAttribute("id", "hello")
    expect(screen.getByText("Centered")).toHaveClass("text-center")
    expect(screen.getByRole("button", { name: "Docs" })).toHaveAttribute(
      "data-slot",
      "button"
    )
    expect(container.querySelector("a")).toBeNull()
    expect(screen.getByRole("img", { name: "Shot" })).toHaveAttribute(
      "src",
      "https://example.com/repo/HEAD/docs/shot.png"
    )
  })
})
