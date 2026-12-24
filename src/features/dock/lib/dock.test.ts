import { describe, expect, it } from "vitest"

import type { AppWindow } from "@/store/windows"

import { getDockInstances } from "@/features/dock/lib/dock"

function makeWindow(id: string, overrides: Partial<AppWindow> = {}): AppWindow {
  return {
    id,
    appId: "finder",
    title: "Finder",
    x: 0,
    y: 0,
    width: 400,
    height: 300,
    restore: null,
    minimized: false,
    maximized: false,
    snapped: null,
    zIndex: 1,
    ...overrides,
  }
}

describe("getDockInstances", () => {
  it("marks focused, visible, and minimized windows separately", () => {
    const windows = {
      a: makeWindow("a", { zIndex: 3 }),
      b: makeWindow("b", { zIndex: 2 }),
      c: makeWindow("c", { zIndex: 1, minimized: true }),
      other: makeWindow("other", { appId: "notes" }),
    }

    expect(getDockInstances(windows, "a", "finder")).toEqual([
      { id: "a", minimized: false, focused: true },
      { id: "b", minimized: false, focused: false },
      { id: "c", minimized: true, focused: false },
    ])
  })
})
