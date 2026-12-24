import { describe, expect, it } from "vitest"

import { getInitials } from "@/lib/common/initials"

describe("getInitials", () => {
  it("builds initials from each word in the name", () => {
    expect(getInitials("Rizky Fauzi Ilmi")).toBe("RFI")
  })

  it("handles extra whitespace, casing, and single names", () => {
    expect(getInitials("  rizky\tfauzi\nilmi  ")).toBe("RFI")
    expect(getInitials("madonna")).toBe("M")
  })

  it("returns an empty string for blank names", () => {
    expect(getInitials("")).toBe("")
    expect(getInitials("   \t\n")).toBe("")
  })
})
