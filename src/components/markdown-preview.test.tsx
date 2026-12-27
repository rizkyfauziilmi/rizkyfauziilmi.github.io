// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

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

  it("maps every heading level and rich markdown block to primitives", () => {
    const markdown = [
      "## Two",
      "### Three",
      "#### Four",
      "##### Five",
      "###### Six",
      "",
      "> Quoted line",
      "",
      "Paragraph line",
      "",
      "---",
      "",
      "```ts",
      "const answer = 42",
      "```",
      "",
      "Inline `code` and [relative](docs/page.md) and [anchor](#two).",
      "",
      "1. First",
      "2. Second",
      "",
      "- Item one",
      "- [x] Done",
      "",
      '<div align="right">Right aligned</div>',
      "",
      "<section>Section note</section>",
    ].join("\n")

    const { container } = render(<MarkdownPreview markdown={markdown} />)

    for (const [level, name] of [
      [2, "Two"],
      [3, "Three"],
      [4, "Four"],
      [5, "Five"],
      [6, "Six"],
    ] as const) {
      expect(screen.getByRole("heading", { level, name })).toHaveAttribute(
        "id",
        name.toLowerCase()
      )
    }
    expect(container.querySelector("blockquote")).not.toBeNull()
    expect(container.querySelector("pre > code")).not.toBeNull()
    expect(screen.getByText("code")).toHaveClass("font-mono")
    expect(container.querySelector("ol")).not.toBeNull()
    expect(container.querySelector("ul")).toHaveClass("list-none")
    expect(screen.getByRole("checkbox")).toHaveAttribute("data-disabled", "")
    expect(screen.getByText("Right aligned")).toHaveClass("text-right")
    expect(screen.getByText("Section note")).toBeInTheDocument()
    expect(screen.getByRole("separator")).toBeInTheDocument()

    const relative = screen.getByRole("button", { name: "relative" })
    expect(relative).toHaveAttribute("href", "docs/page.md")
    expect(relative).not.toHaveAttribute("target")
    expect(relative).not.toHaveAttribute("rel")

    const anchor = screen.getByRole("button", { name: "anchor" })
    expect(anchor).toHaveAttribute("href", "#two")
    expect(anchor).not.toHaveAttribute("target")
  })

  it("routes clicks through onNavigate, scrolls hash links, and frames images", () => {
    const onNavigate = vi.fn()
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView")
    const markdown = [
      "# Target",
      "",
      "[Jump](#target)",
      "",
      "[Guide](guide.md)",
      "",
      "[External](https://example.com)",
      "",
      "![Inline badge](badge.svg)",
      "",
      "![Framed shot](https://cdn.example.com/shot.png)",
      "",
      "[![Badge link](badge.svg)](https://example.com)",
    ].join("\n")

    render(
      <MarkdownPreview
        markdown={markdown}
        onNavigate={onNavigate}
        assetPrefix="https://cdn.example.com/"
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Jump" }))
    expect(scrollIntoView).toHaveBeenCalled()
    expect(onNavigate).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Guide" }))
    expect(onNavigate).toHaveBeenCalledWith("guide.md")

    const badge = screen.getByRole("img", { name: "Inline badge" })
    expect(badge).toHaveClass("inline-block")
    const framed = screen.getByRole("img", { name: "Framed shot" })
    expect(framed).toHaveClass("mx-auto")

    const badgeLink = screen.getByRole("button", { name: /Badge link/ })
    expect(badgeLink).toHaveClass("inline-flex")

    fireEvent.click(screen.getByRole("button", { name: "External" }))
    expect(onNavigate).toHaveBeenCalledWith("https://example.com")

    scrollIntoView.mockRestore()
  })

  it("derives heading anchors from nested inline content and drops empty slugs", () => {
    render(
      <MarkdownPreview
        markdown={["## Hello *world*", "", "## 🚀"].join("\n")}
      />
    )

    expect(
      screen.getByRole("heading", { level: 2, name: "Hello world" })
    ).toHaveAttribute("id", "hello-world")
    const emoji = screen.getByRole("heading", { level: 2, name: "🚀" })
    expect(emoji).not.toHaveAttribute("id")
  })

  it("assigns unique GitHub-style anchors to duplicate headings", () => {
    render(
      <MarkdownPreview
        markdown={[
          "# Setup",
          "",
          "## Setup",
          "",
          "### Search & Advanced",
          "",
          "## Setup",
        ].join("\n")}
      />
    )

    const headings = screen.getAllByRole("heading", { name: "Setup" })
    expect(headings.map((heading) => heading.id)).toEqual([
      "setup",
      "setup-1",
      "setup-2",
    ])
    expect(
      screen.getByRole("heading", { name: "Search & Advanced" })
    ).toHaveAttribute("id", "search--advanced")
  })

  it("renders linked images as anchors when no navigation handler is given", () => {
    const { container } = render(
      <MarkdownPreview
        markdown={[
          "[![Badge](badge.svg)](https://example.com)",
          "",
          "![No source]()",
        ].join("\n")}
        assetPrefix="https://cdn.example.com/"
      />
    )

    const link = screen.getByRole("button", { name: /Badge/ })
    expect(link.tagName).toBe("A")
    expect(link).toHaveAttribute("href", "https://example.com")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveClass("inline-flex")
    expect(container.querySelectorAll("img")).toHaveLength(1)
  })
})
