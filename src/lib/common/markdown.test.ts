import { describe, expect, it } from "vitest"

import { decodeHash, slugifyHeading } from "@/lib/common/markdown"

describe("slugifyHeading", () => {
  it("matches GitHub-style anchors", () => {
    expect(slugifyHeading("Prayer-time accuracy")).toBe("prayer-time-accuracy")
    expect(slugifyHeading("Search & Advanced")).toBe("search--advanced")
    expect(slugifyHeading("At a glance")).toBe("at-a-glance")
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
