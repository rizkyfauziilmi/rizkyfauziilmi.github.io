import {
  decodeHash,
  rehypeHeadingAnchors,
  slugifyHeading,
} from "@/lib/common/markdown"

describe("slugifyHeading", () => {
  it("matches GitHub-style anchors", () => {
    expect(slugifyHeading("Prayer-time accuracy")).toBe("prayer-time-accuracy")
    expect(slugifyHeading("Search & Advanced")).toBe("search--advanced")
    expect(slugifyHeading("At a glance")).toBe("at-a-glance")
  })
})

describe("rehypeHeadingAnchors", () => {
  it("adds unique ids to headings and ignores empty or non-heading nodes", () => {
    const tree = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "h2",
          properties: { className: ["lead"] },
          children: [{ type: "text", value: "Intro" }],
        },
        {
          type: "element",
          tagName: "h2",
          properties: {},
          children: [{ type: "text", value: "Intro" }],
        },
        { type: "element", tagName: "h3", properties: {} },
        {
          type: "element",
          tagName: "h4",
          properties: {},
          children: [{ type: "text" }],
        },
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: "Body" }],
        },
      ],
    }

    rehypeHeadingAnchors()(tree)

    expect(tree.children[0]?.properties).toEqual({
      className: ["lead"],
      id: "intro",
    })
    expect(tree.children[1]?.properties).toEqual({ id: "intro-1" })
    expect(tree.children[2]?.properties).toEqual({})
    expect(tree.children[3]?.properties).toEqual({ id: "-1" })
    expect(tree.children[4]?.properties).toEqual({})
  })
})

describe("decodeHash", () => {
  it("decodes URI-encoded fragments and falls back on invalid input", () => {
    expect(decodeHash("#features")).toBe("features")
    expect(decodeHash("#prayer%20times")).toBe("prayer times")
    expect(decodeHash("#%E0%A4%A")).toBe("%E0%A4%A")
    expect(decodeHash("#")).toBe("")
  })
})
