import { beforeEach, describe, expect, it } from "vitest"

import type { AppId } from "@/components/dashboard/apps"

import { useWindowStore, type AppWindow } from "./windows"

function resetStore() {
  useWindowStore.setState({
    windows: {},
    focusedId: null,
    topZ: 0,
    bounds: { left: 0, top: 0, width: 1280, height: 720 },
    interaction: null,
  })
}

function windowsList() {
  return Object.values(useWindowStore.getState().windows)
}

function open(appId: AppId) {
  useWindowStore.getState().openWindow(appId)
  return windowsList().at(-1) as AppWindow
}

describe("window store", () => {
  beforeEach(resetStore)

  it("opens multiple instances with cascade offset and focus", () => {
    const first = open("finder")
    const second = open("finder")
    expect(windowsList()).toHaveLength(2)
    expect(second.id).not.toBe(first.id)
    expect(second.x).toBe(first.x + 24)
    expect(second.y).toBe(first.y + 24)
    expect(second.zIndex).toBeGreaterThan(first.zIndex)
    expect(useWindowStore.getState().focusedId).toBe(second.id)
  })

  it("focuses windows by raising z-index", () => {
    const first = open("finder")
    const second = open("finder")
    useWindowStore.getState().focusWindow(first.id)
    const state = useWindowStore.getState()
    expect(state.focusedId).toBe(first.id)
    expect(state.windows[first.id].zIndex).toBeGreaterThan(
      state.windows[second.id].zIndex
    )
  })

  it("moves focus to the next visible window on minimize and restores it", () => {
    const first = open("finder")
    const second = open("browser")
    useWindowStore.getState().minimizeWindow(second.id)
    expect(useWindowStore.getState().focusedId).toBe(first.id)
    expect(useWindowStore.getState().windows[second.id].minimized).toBe(true)

    useWindowStore.getState().toggleMinimize(second.id)
    expect(useWindowStore.getState().focusedId).toBe(second.id)
    expect(useWindowStore.getState().windows[second.id].minimized).toBe(false)
  })

  it("closes a window and focuses the remaining top window", () => {
    const first = open("finder")
    const second = open("finder")
    useWindowStore.getState().closeWindow(second.id)
    expect(useWindowStore.getState().focusedId).toBe(first.id)
    useWindowStore.getState().closeWindow(first.id)
    expect(useWindowStore.getState().focusedId).toBeNull()
  })

  it("saves restore rect on maximize and restores it on unmaximize", () => {
    const win = open("notes")
    const original = {
      x: win.x,
      y: win.y,
      width: win.width,
      height: win.height,
    }
    useWindowStore.getState().toggleMaximize(win.id)
    const maximized = useWindowStore.getState().windows[win.id]
    expect(maximized.maximized).toBe(true)
    expect(maximized).toMatchObject({ x: 0, y: 0, width: 1280, height: 720 })
    expect(maximized.restore).toEqual(original)

    useWindowStore.getState().toggleMaximize(win.id)
    const restored = useWindowStore.getState().windows[win.id]
    expect(restored.maximized).toBe(false)
    expect(restored.restore).toBeNull()
    expect(restored).toMatchObject(original)
  })

  it("restores a maximized window to an explicit rect when anchored", () => {
    const win = open("notes")
    useWindowStore.getState().toggleMaximize(win.id)
    useWindowStore.getState().toggleMaximize(win.id, {
      x: 420,
      y: 40,
      width: 700,
      height: 460,
    })
    const restored = useWindowStore.getState().windows[win.id]
    expect(restored.maximized).toBe(false)
    expect(restored).toMatchObject({ x: 420, y: 40, width: 700, height: 460 })
  })

  it("clamps normal and maximized windows when bounds shrink", () => {
    const normal = open("notes")
    const maximized = open("mail")
    useWindowStore.getState().toggleMaximize(maximized.id)
    useWindowStore.getState().setBounds({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
    })
    const state = useWindowStore.getState()
    expect(state.windows[normal.id].width).toBeLessThanOrEqual(500)
    expect(state.windows[normal.id].x).toBe(0)
    expect(state.windows[maximized.id]).toMatchObject({
      x: 0,
      y: 0,
      width: 500,
      height: 400,
    })
  })

  it("toggles minimize for all instances of an app and quits them", () => {
    open("finder")
    open("browser")
    useWindowStore.getState().toggleAppMinimize("browser")
    const browserWindows = windowsList().filter(
      (win) => win.appId === "browser"
    )
    expect(browserWindows.every((win) => win.minimized)).toBe(true)
    expect(windowsList().filter((win) => win.appId === "finder")).toHaveLength(
      1
    )
    expect(windowsList().find((win) => win.appId === "finder")?.minimized).toBe(
      false
    )

    useWindowStore.getState().toggleAppMinimize("browser")
    expect(windowsList().some((win) => !win.minimized)).toBe(true)
    expect(useWindowStore.getState().focusedId).toBe(
      windowsList().find((win) => win.appId === "browser")?.id
    )

    useWindowStore.getState().quitApp("browser")
    expect(windowsList().filter((win) => win.appId === "browser")).toHaveLength(
      0
    )
    expect(useWindowStore.getState().focusedId).toBe(
      windowsList().find((win) => win.appId === "finder")?.id
    )
  })

  it("opens a new window when toggling an app with no instances", () => {
    useWindowStore.getState().toggleAppMinimize("terminal")
    expect(windowsList()).toHaveLength(1)
    expect(windowsList()[0].appId).toBe("terminal")
  })

  it("allows dragging past edges while keeping the title bar reachable", () => {
    const win = open("finder")
    useWindowStore.getState().moveWindow(win.id, -5000, 5000)
    const moved = useWindowStore.getState().windows[win.id]
    expect(moved.x).toBe(80 - moved.width)
    expect(moved.y).toBe(720 - 40)
  })

  it("tracks pointer interaction state", () => {
    useWindowStore.getState().beginInteraction("window-1", "grabbing")
    expect(useWindowStore.getState().interaction).toEqual({
      id: "window-1",
      cursor: "grabbing",
    })
    useWindowStore.getState().endInteraction("other")
    expect(useWindowStore.getState().interaction).not.toBeNull()
    useWindowStore.getState().endInteraction("window-1")
    expect(useWindowStore.getState().interaction).toBeNull()
  })
})
