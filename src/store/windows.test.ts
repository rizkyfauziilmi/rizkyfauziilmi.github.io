import type { AppId } from "@/lib/window/apps"

import { useDockStore } from "@/store/dock"
import { useEditorStore } from "@/store/editor"
import { useFinderStore } from "@/store/finder"
import { useLibraryStore } from "@/store/library"
import { useViewerStore } from "@/store/viewer"
import { useWindowStore, type AppWindow } from "@/store/windows"

function windowsList() {
  return Object.values(useWindowStore.getState().windows)
}

function open(appId: AppId) {
  useWindowStore.getState().openWindow(appId)
  return windowsList().at(-1) as AppWindow
}

describe("window store", () => {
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

  it("opens a Finder window at an explicit location", () => {
    useWindowStore.getState().openFinderWindow("/Trash")

    const finder = windowsList().at(-1) as AppWindow
    expect(finder.appId).toBe("finder")
    expect(useFinderStore.getState().sessions[finder.id]?.path).toBe("/Trash")
  })

  it("reuses a single-instance app window and focuses it", () => {
    const first = open("settings")
    const second = open("settings")
    expect(second.id).toBe(first.id)
    expect(windowsList()).toHaveLength(1)
    expect(useWindowStore.getState().focusedId).toBe(first.id)

    const finder = open("finder")
    expect(useWindowStore.getState().focusedId).toBe(finder.id)
    open("settings")
    expect(windowsList()).toHaveLength(2)
    expect(useWindowStore.getState().focusedId).toBe(first.id)
    expect(useWindowStore.getState().windows[first.id].zIndex).toBeGreaterThan(
      useWindowStore.getState().windows[finder.id].zIndex
    )
  })

  it("restores a minimized single-instance window instead of opening another", () => {
    const settings = open("settings")
    const finder = open("finder")
    useWindowStore.getState().minimizeWindow(settings.id)

    useWindowStore.getState().openWindow("settings")
    expect(windowsList()).toHaveLength(2)
    expect(useWindowStore.getState().windows[settings.id].minimized).toBe(false)
    expect(useWindowStore.getState().focusedId).toBe(settings.id)
    expect(
      useWindowStore.getState().windows[settings.id].zIndex
    ).toBeGreaterThan(useWindowStore.getState().windows[finder.id].zIndex)
  })

  it("opens a window again after closing the single instance", () => {
    const first = open("settings")
    useWindowStore.getState().closeWindow(first.id)
    expect(windowsList()).toHaveLength(0)

    useWindowStore.getState().openWindow("settings")
    const reopened = windowsList()[0]
    expect(windowsList()).toHaveLength(1)
    expect(reopened.appId).toBe("settings")
    expect(reopened.minimized).toBe(false)
    expect(useWindowStore.getState().focusedId).toBe(reopened.id)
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
    const win = open("library")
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

  it("restores maximized and snapped windows without a saved restore rect", () => {
    const win = open("library")
    useWindowStore.setState((state) => ({
      windows: {
        ...state.windows,
        [win.id]: {
          ...state.windows[win.id],
          maximized: true,
          restore: null,
        },
      },
    }))
    useWindowStore.getState().toggleMaximize(win.id)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      maximized: false,
      x: win.x,
      y: win.y,
      width: win.width,
      height: win.height,
    })

    useWindowStore.setState((state) => ({
      windows: {
        ...state.windows,
        [win.id]: {
          ...state.windows[win.id],
          snapped: "left",
          restore: null,
        },
      },
    }))
    useWindowStore.getState().unsnapWindow(win.id)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      snapped: null,
      restore: null,
      x: win.x,
      y: win.y,
    })
  })

  it("restores a maximized window to an explicit rect when anchored", () => {
    const win = open("library")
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

  it("snaps, keeps the original restore rect, and unsnaps", () => {
    const win = open("library")
    const original = {
      x: win.x,
      y: win.y,
      width: win.width,
      height: win.height,
    }
    useWindowStore.getState().snapWindow(win.id, "left")
    const snapped = useWindowStore.getState().windows[win.id]
    expect(snapped).toMatchObject({
      x: 4,
      y: 4,
      width: 632,
      height: 712,
      snapped: "left",
      restore: original,
    })

    useWindowStore.getState().snapWindow(win.id, "right")
    const resnapped = useWindowStore.getState().windows[win.id]
    expect(resnapped).toMatchObject({
      x: 644,
      y: 4,
      width: 632,
      height: 712,
      snapped: "right",
      restore: original,
    })

    useWindowStore.getState().unsnapWindow(win.id)
    const restored = useWindowStore.getState().windows[win.id]
    expect(restored).toMatchObject({
      ...original,
      snapped: null,
      restore: null,
    })
  })

  it("recomputes snapped windows when bounds change", () => {
    const win = open("library")
    useWindowStore.getState().snapWindow(win.id, "top-left")
    useWindowStore.getState().setBounds({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
    })
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 4,
      y: 4,
      width: 242,
      height: 192,
      snapped: "top-left",
    })
  })

  it("maximizes a snapped window and restores to the snapped rect", () => {
    const win = open("library")
    useWindowStore.getState().snapWindow(win.id, "left")
    useWindowStore.getState().toggleMaximize(win.id)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      maximized: true,
      snapped: null,
    })
    useWindowStore.getState().toggleMaximize(win.id)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 4,
      y: 4,
      width: 632,
      height: 712,
      maximized: false,
      snapped: null,
    })
  })

  it("clears snapped state when resized", () => {
    const win = open("library")
    useWindowStore.getState().snapWindow(win.id, "left")
    useWindowStore.getState().resizeWindow(win.id, {
      x: 0,
      y: 0,
      width: 500,
      height: 600,
    })
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      width: 500,
      height: 600,
      snapped: null,
    })

    useWindowStore.getState().snapWindow(win.id, "left")
    useWindowStore
      .getState()
      .resizeWindow(win.id, { x: 4, y: 4, width: 500, height: 712 }, "e")
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      width: 500,
      snapped: null,
      restore: null,
    })
  })

  it("resizes adjacent snapped windows on the dragged edge", () => {
    const left = open("library")
    const right = open("browser")
    useWindowStore.getState().snapWindow(left.id, "left")
    useWindowStore.getState().snapWindow(right.id, "right")
    useWindowStore
      .getState()
      .resizeWindow(left.id, { x: 4, y: 4, width: 732, height: 712 }, "e")
    const state = useWindowStore.getState()
    expect(state.windows[left.id]).toMatchObject({
      x: 4,
      width: 732,
      snapped: "left",
    })
    expect(state.windows[right.id]).toMatchObject({
      x: 744,
      y: 4,
      width: 532,
      height: 712,
      snapped: "right",
    })
    expect(
      state.windows[right.id].x -
        (state.windows[left.id].x + state.windows[left.id].width)
    ).toBe(8)
  })

  it("resizes stacked and three-window snap layouts together", () => {
    const left = open("library")
    const topRight = open("browser")
    const bottomRight = open("terminal")
    useWindowStore.getState().snapWindow(left.id, "left")
    useWindowStore.getState().snapWindow(topRight.id, "top-right")
    useWindowStore.getState().snapWindow(bottomRight.id, "bottom-right")
    useWindowStore
      .getState()
      .resizeWindow(left.id, { x: 4, y: 4, width: 732, height: 712 }, "e")
    const state = useWindowStore.getState()
    expect(state.windows[topRight.id]).toMatchObject({
      x: 744,
      width: 532,
    })
    expect(state.windows[bottomRight.id]).toMatchObject({
      x: 744,
      width: 532,
    })

    useWindowStore
      .getState()
      .resizeWindow(topRight.id, { x: 744, y: 4, width: 532, height: 402 }, "s")
    const vertical = useWindowStore.getState()
    expect(vertical.windows[topRight.id]).toMatchObject({ height: 402 })
    expect(vertical.windows[bottomRight.id]).toMatchObject({
      y: 414,
      height: 302,
    })
  })

  it("moves every snapped window along a shared boundary line", () => {
    const topLeft = open("finder")
    const bottomLeft = open("browser")
    const right = open("terminal")
    useWindowStore.getState().snapWindow(topLeft.id, "top-left")
    useWindowStore.getState().snapWindow(bottomLeft.id, "bottom-left")
    useWindowStore.getState().snapWindow(right.id, "right")
    useWindowStore
      .getState()
      .resizeWindow(topLeft.id, { x: 4, y: 4, width: 732, height: 352 }, "e")
    const state = useWindowStore.getState()
    expect(state.windows[topLeft.id]).toMatchObject({
      x: 4,
      width: 732,
      snapped: "top-left",
    })
    expect(state.windows[bottomLeft.id]).toMatchObject({
      x: 4,
      width: 732,
      snapped: "bottom-left",
    })
    expect(state.windows[right.id]).toMatchObject({
      x: 744,
      width: 532,
      snapped: "right",
    })
    expect(
      state.windows[right.id].x -
        (state.windows[bottomLeft.id].x + state.windows[bottomLeft.id].width)
    ).toBe(8)
  })

  it("stops coupled resize at the neighbor minimum size", () => {
    const left = open("library")
    const right = open("browser")
    useWindowStore.getState().snapWindow(left.id, "left")
    useWindowStore.getState().snapWindow(right.id, "right")
    useWindowStore
      .getState()
      .resizeWindow(left.id, { x: 4, y: 4, width: 1200, height: 712 }, "e")
    const state = useWindowStore.getState()
    expect(state.windows[left.id].width).toBe(944)
    expect(state.windows[right.id]).toMatchObject({ x: 956, width: 320 })
  })

  it("clamps normal and maximized windows when bounds shrink", () => {
    const normal = open("library")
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

  it("clamps stored restore rects when bounds shrink", () => {
    const normal = open("library")
    const maximized = open("mail")
    const snapped = open("code")
    useWindowStore.getState().toggleMaximize(maximized.id)
    useWindowStore.getState().snapWindow(snapped.id, "left")
    useWindowStore.setState((state) => ({
      windows: {
        ...state.windows,
        [normal.id]: {
          ...state.windows[normal.id],
          restore: { x: 900, y: 600, width: 900, height: 500 },
        },
        [maximized.id]: {
          ...state.windows[maximized.id],
          restore: null,
        },
        [snapped.id]: {
          ...state.windows[snapped.id],
          restore: null,
        },
      },
    }))

    useWindowStore.getState().setBounds({
      left: 0,
      top: 0,
      width: 500,
      height: 400,
    })
    const state = useWindowStore.getState()
    expect(state.windows[normal.id].restore).toEqual({
      x: 0,
      y: 0,
      width: 500,
      height: 400,
    })
    expect(state.windows[maximized.id].restore).toBeNull()
    expect(state.windows[snapped.id].restore).toBeNull()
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

  it("keeps focus on another app while minimizing and restores multiple instances", () => {
    const first = open("browser")
    const second = open("browser")
    const finder = open("finder")

    useWindowStore.getState().toggleAppMinimize("browser")
    expect(useWindowStore.getState().focusedId).toBe(finder.id)
    expect(useWindowStore.getState().windows[first.id].minimized).toBe(true)
    expect(useWindowStore.getState().windows[second.id].minimized).toBe(true)

    useWindowStore.getState().toggleAppMinimize("browser")
    expect(useWindowStore.getState().windows[first.id].minimized).toBe(false)
    expect(useWindowStore.getState().windows[second.id].minimized).toBe(false)
    expect([first.id, second.id, finder.id]).toContain(
      useWindowStore.getState().focusedId
    )
  })

  it("keeps another app focused when quitting and handles a null focus", () => {
    open("browser")
    const finder = open("finder")
    useWindowStore.getState().quitApp("browser")
    expect(useWindowStore.getState().focusedId).toBe(finder.id)

    const browser = open("browser")
    useWindowStore.setState({ focusedId: null })
    useWindowStore.getState().quitApp("browser")
    expect(useWindowStore.getState().windows[browser.id]).toBeUndefined()
    expect(useWindowStore.getState().focusedId).toBe(finder.id)
  })

  it("opens a new window when toggling an app with no instances", () => {
    useWindowStore.getState().toggleAppMinimize("terminal")
    expect(windowsList()).toHaveLength(1)
    expect(windowsList()[0].appId).toBe("terminal")
  })

  it("creates editor sessions with code windows and cleans them up", () => {
    const first = open("code")
    const second = open("code")
    expect(useEditorStore.getState().sessions[first.id]).toBeDefined()
    expect(useEditorStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().closeWindow(first.id)
    expect(useEditorStore.getState().sessions[first.id]).toBeUndefined()
    expect(useEditorStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().quitApp("code")
    expect(useEditorStore.getState().sessions).toEqual({})

    open("code")
    useWindowStore.getState().resetWindows()
    expect(useEditorStore.getState().sessions).toEqual({})
  })

  it("creates finder sessions with finder windows and cleans them up", () => {
    const first = open("finder")
    const second = open("finder")
    expect(useFinderStore.getState().sessions[first.id]).toBeDefined()
    expect(useFinderStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().closeWindow(first.id)
    expect(useFinderStore.getState().sessions[first.id]).toBeUndefined()
    expect(useFinderStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().quitApp("finder")
    expect(useFinderStore.getState().sessions).toEqual({})

    open("finder")
    useWindowStore.getState().closeAllWindows()
    expect(useFinderStore.getState().sessions).toEqual({})

    open("finder")
    useWindowStore.getState().resetWindows()
    expect(useFinderStore.getState().sessions).toEqual({})
  })

  it("creates library sessions with library windows and cleans them up", () => {
    const first = open("library")
    const second = open("library")
    expect(useLibraryStore.getState().sessions[first.id]).toBeDefined()
    expect(useLibraryStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().closeWindow(first.id)
    expect(useLibraryStore.getState().sessions[first.id]).toBeUndefined()
    expect(useLibraryStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().quitApp("library")
    expect(useLibraryStore.getState().sessions).toEqual({})

    open("library")
    useWindowStore.getState().resetWindows()
    expect(useLibraryStore.getState().sessions).toEqual({})
  })

  it("opens file viewer windows with file titles and cleans up sessions", () => {
    useWindowStore
      .getState()
      .openFileWindow("/home/rizkyfauziilmi/Documents/cv.pdf")
    const first = windowsList().at(-1) as AppWindow
    expect(first).toMatchObject({ appId: "viewer", title: "cv.pdf" })
    expect(useViewerStore.getState().sessions[first.id]).toEqual({
      path: "/home/rizkyfauziilmi/Documents/cv.pdf",
    })

    useWindowStore.getState().openFileWindow("README.md")
    const second = windowsList().at(-1) as AppWindow
    expect(second).toMatchObject({ appId: "viewer", title: "README.md" })
    expect(second.id).not.toBe(first.id)
    expect(useViewerStore.getState().sessions[second.id]).toEqual({
      path: "/home/rizkyfauziilmi/README.md",
    })

    useWindowStore.getState().openFileWindow("/missing.pdf")
    const missing = windowsList().at(-1) as AppWindow
    expect(missing).toMatchObject({ appId: "viewer", title: "Viewer" })
    expect(useViewerStore.getState().sessions[missing.id]).toEqual({
      path: null,
    })

    useWindowStore.getState().openWindow("viewer")
    const blank = windowsList().at(-1) as AppWindow
    expect(useViewerStore.getState().sessions[blank.id]).toEqual({
      path: null,
    })
    useWindowStore.getState().closeWindow(blank.id)
    expect(useViewerStore.getState().sessions[blank.id]).toBeUndefined()

    useWindowStore.getState().closeWindow(first.id)
    expect(useViewerStore.getState().sessions[first.id]).toBeUndefined()
    expect(useViewerStore.getState().sessions[second.id]).toBeDefined()

    useWindowStore.getState().quitApp("viewer")
    expect(useViewerStore.getState().sessions).toEqual({})

    useWindowStore.getState().openFileWindow("README.md")
    useWindowStore.getState().resetWindows()
    expect(useViewerStore.getState().sessions).toEqual({})

    useWindowStore.getState().openFileWindow("README.md")
    useWindowStore.getState().closeAllWindows()
    expect(useViewerStore.getState().sessions).toEqual({})
  })

  it("allows dragging past edges while keeping the title bar reachable", () => {
    const win = open("finder")
    useWindowStore.getState().moveWindow(win.id, -5000, 5000)
    const moved = useWindowStore.getState().windows[win.id]
    expect(moved.x).toBe(80 - moved.width)
    expect(moved.y).toBe(720 - 40)
  })

  it("keeps windows fully above the work area when dock auto-hide is off", () => {
    const win = open("finder")
    useDockStore.getState().setAutoHide(false)

    useWindowStore.getState().moveWindow(win.id, win.x, 5000)
    const moved = useWindowStore.getState().windows[win.id]
    expect(moved.y).toBe(720 - moved.height)
    expect(moved.y + moved.height).toBe(720)

    useWindowStore
      .getState()
      .resizeWindow(win.id, { x: 0, y: 600, width: 400, height: 300 }, "s")
    const resized = useWindowStore.getState().windows[win.id]
    expect(resized.y).toBe(420)
    expect(resized.y + resized.height).toBe(720)

    useWindowStore.setState((state) => ({
      windows: {
        ...state.windows,
        [win.id]: {
          ...state.windows[win.id],
          y: 600,
          height: 300,
        },
      },
    }))
    useWindowStore.getState().toggleMaximize(win.id)
    expect(useWindowStore.getState().windows[win.id].restore).toMatchObject({
      y: 420,
      height: 300,
    })
    useWindowStore.getState().toggleMaximize(win.id)
    const restored = useWindowStore.getState().windows[win.id]
    expect(restored.y).toBe(420)
    expect(restored.y + restored.height).toBe(720)

    useDockStore.getState().setAutoHide(true)
    useWindowStore.getState().moveWindow(win.id, win.x, 5000)
    expect(useWindowStore.getState().windows[win.id].y).toBe(720 - 40)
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

  it("persists window layout without transient state", () => {
    const win = open("finder")
    useWindowStore.getState().beginInteraction(win.id, "grabbing")
    useWindowStore.getState().setSnapPreview({ id: win.id, zone: "left" })
    const partialize = useWindowStore.persist.getOptions().partialize
    const persisted = partialize?.(useWindowStore.getState())

    expect(persisted).toMatchObject({
      focusedId: win.id,
      windows: { [win.id]: { id: win.id } },
    })
    expect(persisted).not.toHaveProperty("interaction")
    expect(persisted).not.toHaveProperty("snapPreview")
  })

  it("creates unique window ids after restoring persisted windows", () => {
    const existing = open("finder")
    useWindowStore.setState({
      windows: {
        ...useWindowStore.getState().windows,
        "window-7": { ...existing, id: "window-7" },
      },
    })

    expect(open("browser").id).toBe("window-8")
  })

  it("ignores windows whose ids do not follow the generated pattern", () => {
    const existing = open("finder")
    useWindowStore.setState({
      windows: {
        custom: { ...existing, id: "custom" },
      },
    })

    expect(open("browser").id).toBe("window-1")
  })

  it("sorts multiple visible windows when minimizing the focused window", () => {
    open("finder")
    const second = open("browser")
    const last = open("terminal")
    useWindowStore.getState().minimizeWindow(last.id)
    expect(useWindowStore.getState().focusedId).toBe(second.id)
  })

  it("resets windows and transient state", () => {
    const win = open("finder")
    useWindowStore.getState().beginInteraction(win.id, "grabbing")
    useWindowStore.getState().setSnapPreview({ id: win.id, zone: "left" })

    useWindowStore.getState().resetWindows()

    expect(useWindowStore.getState()).toMatchObject({
      windows: {},
      focusedId: null,
      topZ: 0,
      interaction: null,
      snapPreview: null,
    })
  })

  it("closes all windows with session and transient cleanup", () => {
    const initial = useWindowStore.getState()
    initial.closeAllWindows()
    expect(useWindowStore.getState()).toBe(initial)

    const code = open("code")
    open("library")
    useWindowStore.getState().beginInteraction(code.id, "grabbing")
    useWindowStore.getState().setSnapPreview({ id: code.id, zone: "left" })

    useWindowStore.getState().closeAllWindows()

    expect(useWindowStore.getState()).toMatchObject({
      windows: {},
      focusedId: null,
      topZ: 0,
      interaction: null,
      snapPreview: null,
    })
    expect(useEditorStore.getState().sessions).toEqual({})
    expect(useLibraryStore.getState().sessions).toEqual({})
  })
})

describe("window store persistence normalization", () => {
  const windowBase = {
    appId: "finder",
    title: "Finder",
    x: 100,
    y: 80,
    width: 720,
    height: 480,
    restore: { x: 10, y: 20, width: 500, height: 300 },
    minimized: false,
    maximized: false,
    snapped: null,
    zIndex: 4,
  }

  it("normalizes persisted windows and repairs focus and z-order", () => {
    const options = useWindowStore.persist.getOptions()
    const migrated = options.migrate?.(
      {
        bounds: { left: 10, top: 20, width: 1280, height: 720 },
        focusedId: "window-2",
        topZ: 99,
        windows: {
          "window-1": {
            ...windowBase,
            id: "window-1",
            snapped: "left",
          },
          "window-2": {
            ...windowBase,
            id: "window-2",
            minimized: true,
            restore: null,
            snapped: "bogus",
            zIndex: 3,
          },
          "window-3": { ...windowBase, id: "other" },
          "window-4": { ...windowBase, id: "window-4", appId: "missing" },
          "window-5": {
            ...windowBase,
            id: "window-5",
            x: Number.NaN,
          },
          "window-6": {
            ...windowBase,
            id: "window-6",
            appId: "settings",
            title: 42,
            maximized: true,
            snapped: "left",
            zIndex: "high",
            restore: { x: 0, y: 0, width: -1, height: 100 },
          },
          "window-7": null,
          "window-8": {
            id: "window-8",
            appId: "mail",
            x: 0,
            y: 0,
            width: 320,
            height: 200,
            zIndex: -1,
            restore: "bad",
          },
        },
      },
      0
    )

    expect(migrated).toEqual({
      bounds: { left: 10, top: 20, width: 1280, height: 720 },
      focusedId: "window-1",
      topZ: 4,
      windows: {
        "window-1": {
          ...windowBase,
          id: "window-1",
          snapped: "left",
          x: 4,
          y: 4,
          width: 632,
          height: 712,
        },
        "window-2": {
          ...windowBase,
          id: "window-2",
          minimized: true,
          restore: null,
          snapped: null,
          zIndex: 3,
        },
        "window-6": {
          ...windowBase,
          id: "window-6",
          appId: "settings",
          title: "Settings",
          maximized: true,
          snapped: null,
          zIndex: 0,
          x: 0,
          y: 0,
          width: 1280,
          height: 720,
          restore: null,
        },
        "window-8": {
          id: "window-8",
          appId: "mail",
          title: "Mail",
          x: 0,
          y: 0,
          width: 320,
          height: 200,
          restore: null,
          minimized: false,
          maximized: false,
          snapped: null,
          zIndex: 0,
        },
      },
    })
  })

  it("falls back to default bounds and empty windows for corrupt state", () => {
    const options = useWindowStore.persist.getOptions()
    expect(options.migrate?.(null, 0)).toEqual({
      windows: {},
      focusedId: null,
      topZ: 0,
      bounds: { left: 0, top: 0, width: 1280, height: 720 },
    })
    expect(
      options.migrate?.(
        {
          windows: null,
          bounds: { left: 0, top: 0, width: 0, height: 720 },
          focusedId: 42,
        },
        0
      )
    ).toEqual({
      windows: {},
      focusedId: null,
      topZ: 0,
      bounds: { left: 0, top: 0, width: 1280, height: 720 },
    })

    const merged = options.merge?.(
      { windows: null, bounds: null },
      useWindowStore.getState()
    )
    expect(merged).toMatchObject({
      windows: {},
      focusedId: null,
      topZ: 0,
      bounds: { left: 0, top: 0, width: 1280, height: 720 },
    })
  })
})

describe("window store guards", () => {
  it("ignores unknown windows and unavailable apps", () => {
    useWindowStore.getState().openWindow("missing" as AppId)
    expect(windowsList()).toHaveLength(0)

    const win = open("library")
    const before = { ...useWindowStore.getState().windows[win.id] }
    useWindowStore.getState().closeWindow("missing")
    useWindowStore.getState().minimizeWindow("missing")
    useWindowStore.getState().toggleMinimize("missing")
    useWindowStore.getState().toggleMaximize("missing")
    useWindowStore.getState().snapWindow("missing", "left")
    useWindowStore.getState().unsnapWindow("missing")
    useWindowStore.getState().focusWindow("missing")
    useWindowStore.getState().moveWindow("missing", 1, 1)
    useWindowStore
      .getState()
      .resizeWindow("missing", { x: 0, y: 0, width: 400, height: 300 }, "e")
    useWindowStore.getState().quitApp("mail")

    expect(useWindowStore.getState().windows[win.id]).toEqual(before)
  })

  it("ignores geometry and focus changes for minimized or maximized windows", () => {
    const win = open("library")
    useWindowStore.getState().minimizeWindow(win.id)
    const minimized = { ...useWindowStore.getState().windows[win.id] }
    useWindowStore.getState().minimizeWindow(win.id)
    useWindowStore.getState().focusWindow(win.id)
    useWindowStore.getState().toggleMaximize(win.id)
    useWindowStore.getState().snapWindow(win.id, "left")
    useWindowStore.getState().moveWindow(win.id, 10, 10)
    useWindowStore
      .getState()
      .resizeWindow(win.id, { x: 0, y: 0, width: 400, height: 300 }, "e")
    expect(useWindowStore.getState().windows[win.id]).toEqual(minimized)

    useWindowStore.getState().toggleMinimize(win.id)
    expect(useWindowStore.getState().windows[win.id].minimized).toBe(false)
    useWindowStore.getState().toggleMinimize(win.id)
    expect(useWindowStore.getState().windows[win.id].minimized).toBe(true)

    useWindowStore.getState().toggleMinimize(win.id)
    const normal = open("browser")
    useWindowStore.getState().toggleMaximize(normal.id)
    const maximized = { ...useWindowStore.getState().windows[normal.id] }
    useWindowStore.getState().snapWindow(normal.id, "left")
    useWindowStore.getState().moveWindow(normal.id, 10, 10)
    useWindowStore
      .getState()
      .resizeWindow(normal.id, { x: 0, y: 0, width: 400, height: 300 }, "e")
    expect(useWindowStore.getState().windows[normal.id]).toEqual(maximized)
  })

  it("treats unchanged geometry, bounds, and unsnapped windows as no-ops", () => {
    const win = open("finder")
    const before = useWindowStore.getState()
    useWindowStore.getState().focusWindow(win.id)
    useWindowStore.getState().moveWindow(win.id, win.x, win.y)
    useWindowStore.getState().resizeWindow(win.id, {
      x: win.x,
      y: win.y,
      width: win.width,
      height: win.height,
    })
    useWindowStore.getState().unsnapWindow(win.id)
    expect(useWindowStore.getState()).toBe(before)

    const bounds = useWindowStore.getState().bounds
    useWindowStore.getState().setBounds(bounds)
    useWindowStore.getState().setBounds({ ...bounds, width: 0, height: 100 })
    useWindowStore.getState().setBounds({ ...bounds, width: 100, height: 0 })
    expect(useWindowStore.getState().bounds).toEqual(bounds)

    useWindowStore.getState().setSnapPreview({ id: win.id, zone: "left" })
    const withPreview = useWindowStore.getState()
    useWindowStore.getState().setSnapPreview({ id: win.id, zone: "left" })
    expect(useWindowStore.getState()).toBe(withPreview)
  })

  it("keeps snapped geometry unchanged when a coupled resize is a no-op", () => {
    const left = open("library")
    const right = open("browser")
    useWindowStore.getState().snapWindow(left.id, "left")
    useWindowStore.getState().snapWindow(right.id, "right")
    const snapped = { ...useWindowStore.getState().windows[left.id] }
    const before = useWindowStore.getState()
    useWindowStore.getState().resizeWindow(
      left.id,
      {
        x: snapped.x,
        y: snapped.y,
        width: snapped.width,
        height: snapped.height,
      },
      "e"
    )
    expect(useWindowStore.getState()).toBe(before)
    expect(useWindowStore.getState().windows[left.id]).toEqual(snapped)
  })
})
