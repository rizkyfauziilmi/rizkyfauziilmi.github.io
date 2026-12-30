// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { Dock } from "@/features/dock/components/dock"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"
import { useFinderStore } from "@/store/finder"
import { useWindowStore } from "@/store/windows"

const defaultLabels = [
  "Applications",
  "Browser",
  "Finder",
  "Terminal",
  "Code",
  "Mail",
  "Trash",
]

function windows() {
  return Object.values(useWindowStore.getState().windows)
}

describe("Dock", () => {
  const originalInnerWidth = Object.getOwnPropertyDescriptor(
    window,
    "innerWidth"
  )
  const originalInnerHeight = Object.getOwnPropertyDescriptor(
    window,
    "innerHeight"
  )

  afterEach(() => {
    vi.restoreAllMocks()
    if (originalInnerWidth) {
      Object.defineProperty(window, "innerWidth", originalInnerWidth)
    }
    if (originalInnerHeight) {
      Object.defineProperty(window, "innerHeight", originalInnerHeight)
    }
  })

  it("renders pinned apps and toggles its window minimized and focused", async () => {
    const user = userEvent.setup()
    render(<Dock />)

    const list = screen.getByRole("list", { name: "Dock" })
    expect(list).toBeInTheDocument()
    expect(
      within(list)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"))
    ).toEqual(defaultLabels)
    for (const hidden of ["Music", "Library", "Settings"]) {
      expect(
        screen.queryByRole("button", { name: hidden })
      ).not.toBeInTheDocument()
    }

    const finder = screen.getByRole("button", { name: "Finder" })
    await user.click(finder)
    expect(windows()).toHaveLength(1)
    expect(windows()[0]).toMatchObject({ appId: "finder", minimized: false })
    expect(finder).toHaveAttribute("aria-pressed", "true")

    await user.click(finder)
    expect(windows()[0].minimized).toBe(true)

    await user.click(finder)
    expect(windows()[0].minimized).toBe(false)
    expect(useWindowStore.getState().focusedId).toBe(windows()[0].id)
  })

  it("opens Finder at the empty Trash view from the Trash icon", async () => {
    const user = userEvent.setup()
    render(<Dock />)

    await user.click(screen.getByRole("button", { name: "Trash" }))

    const finderWindows = windows().filter((win) => win.appId === "finder")
    expect(finderWindows).toHaveLength(1)
    expect(useFinderStore.getState().sessions[finderWindows[0].id]?.path).toBe(
      "/Trash"
    )
  })

  it("opens a new window and quits the app from its context menu", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    const finder = screen.getByRole("button", { name: "Finder" })
    await user.click(finder)

    fireEvent.contextMenu(finder)
    await user.click(
      await screen.findByRole("menuitem", { name: "New Window" })
    )
    expect(windows()).toHaveLength(2)

    fireEvent.contextMenu(finder)
    await user.click(
      await screen.findByRole("menuitem", { name: "Quit Window" })
    )
    expect(windows()).toHaveLength(0)
  })

  it("reorders apps from the context menu, keeps window indicators, and resets", async () => {
    const user = userEvent.setup()
    const { container } = render(<Dock />)
    const list = screen.getByRole("list", { name: "Dock" })
    const finder = screen.getByRole("button", { name: "Finder" })
    const labels = () =>
      within(list)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"))

    fireEvent.contextMenu(finder)
    expect(
      await screen.findByRole("menuitem", { name: "Move Left" })
    ).not.toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByRole("menuitem", { name: "Reset Dock Order" })
    ).toHaveAttribute("aria-disabled", "true")
    await user.click(screen.getByRole("menuitem", { name: "Move Left" }))
    expect(labels()).toEqual([
      "Applications",
      "Finder",
      "Browser",
      "Terminal",
      "Code",
      "Mail",
      "Trash",
    ])
    expect(useDockStore.getState().order).toEqual([
      "finder",
      "browser",
      "terminal",
      "code",
      "mail",
    ])
    expect(screen.getByRole("status")).toHaveTextContent(
      "Finder moved to position 1 of 5"
    )

    fireEvent.contextMenu(screen.getByRole("button", { name: "Finder" }))
    expect(
      await screen.findByRole("menuitem", { name: "Move Left" })
    ).toHaveAttribute("aria-disabled", "true")
    await user.click(screen.getByRole("menuitem", { name: "Move Right" }))
    expect(labels()).toEqual(defaultLabels)
    expect(screen.getByRole("status")).toHaveTextContent(
      "Finder moved to position 2 of 5"
    )

    fireEvent.contextMenu(screen.getByRole("button", { name: "Finder" }))
    await user.click(
      await screen.findByRole("menuitem", { name: "Move Right" })
    )
    expect(labels()).toEqual([
      "Applications",
      "Browser",
      "Terminal",
      "Finder",
      "Code",
      "Mail",
      "Trash",
    ])

    fireEvent.contextMenu(screen.getByRole("button", { name: "Mail" }))
    expect(
      await screen.findByRole("menuitem", { name: "Move Right" })
    ).toHaveAttribute("aria-disabled", "true")
    await user.click(screen.getByRole("menuitem", { name: "Reset Dock Order" }))
    expect(labels()).toEqual(defaultLabels)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(screen.getByRole("status")).toHaveTextContent("Dock order reset")

    await user.click(finder)
    expect(windows()).toHaveLength(1)
    expect(windows()[0]).toMatchObject({ appId: "finder", minimized: false })
    expect(finder).toHaveAttribute("aria-pressed", "true")
    expect(
      container.querySelector(
        '[data-dock-app="finder"] [data-window-indicator="focused"]'
      )
    ).toBeInTheDocument()
  })

  it("shows running unpinned apps before Trash and hides them when closed", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    const list = screen.getByRole("list", { name: "Dock" })
    const labels = () =>
      within(list)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"))
    const appIds = () =>
      Array.from(list.querySelectorAll("[data-dock-app]")).map((item) =>
        item.getAttribute("data-dock-app")
      )

    expect(labels()).toEqual(defaultLabels)

    act(() => {
      useWindowStore.getState().openWindow("library")
      useWindowStore.getState().openWindow("music")
      useWindowStore.getState().openWindow("settings")
    })
    expect(labels()).toEqual([
      "Applications",
      "Browser",
      "Finder",
      "Terminal",
      "Code",
      "Mail",
      "Library",
      "Music",
      "Settings",
      "Trash",
    ])
    expect(appIds()).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "library",
      "music",
      "settings",
    ])

    await user.click(screen.getByRole("button", { name: "Settings" }))
    expect(windows().find((win) => win.appId === "settings")?.minimized).toBe(
      true
    )
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument()

    act(() => {
      useWindowStore.getState().quitApp("settings")
      useWindowStore.getState().quitApp("music")
      useWindowStore.getState().quitApp("library")
    })
    expect(labels()).toEqual(defaultLabels)
  })

  it("reorders running unpinned apps from the context menu", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    act(() => {
      useWindowStore.getState().openWindow("music")
      useWindowStore.getState().openWindow("settings")
    })

    fireEvent.contextMenu(screen.getByRole("button", { name: "Settings" }))
    expect(
      await screen.findByRole("menuitem", { name: "Move Left" })
    ).not.toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByRole("menuitem", { name: "Move Right" })
    ).toHaveAttribute("aria-disabled", "true")
    await user.click(screen.getByRole("menuitem", { name: "Move Left" }))

    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "settings",
      "music",
      "viewer",
    ])
    expect(screen.getByRole("status")).toHaveTextContent(
      "Settings moved to position 1 of 2"
    )
    const list = screen.getByRole("list", { name: "Dock" })
    expect(
      within(list)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"))
        .slice(-4)
    ).toEqual(["Mail", "Settings", "Music", "Trash"])
  })

  it("omits Pin to Dock for running Viewer windows", async () => {
    render(<Dock />)
    act(() => useWindowStore.getState().openWindow("viewer"))

    fireEvent.contextMenu(screen.getByRole("button", { name: "Viewer" }))
    expect(
      await screen.findByRole("menuitem", { name: "New Window" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: "Pin to Dock" })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("menuitem", { name: "Quit Window" })
    ).toBeInTheDocument()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
  })

  it("pins and unpins apps from the dock context menu", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    act(() => useWindowStore.getState().openWindow("settings"))

    fireEvent.contextMenu(screen.getByRole("button", { name: "Settings" }))
    expect(
      await screen.findByRole("menuitem", { name: "Quit Window" })
    ).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Move Left" })).toHaveAttribute(
      "aria-disabled",
      "true"
    )
    await user.click(screen.getByRole("menuitem", { name: "Pin to Dock" }))
    expect(useDockStore.getState().order).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "settings",
    ])
    expect(screen.getByRole("status")).toHaveTextContent(
      "Settings pinned to position 6 of 6"
    )

    fireEvent.contextMenu(screen.getByRole("button", { name: "Settings" }))
    await user.click(
      await screen.findByRole("menuitem", { name: "Unpin from Dock" })
    )
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(screen.getByRole("status")).toHaveTextContent("Settings unpinned")
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument()
  })

  it("offers only close all windows and reset dock order on the Applications button", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    const apps = screen.getByRole("button", { name: "Applications" })
    act(() => {
      useWindowStore.getState().openWindow("finder")
      useWindowStore.getState().openWindow("music")
      useDockStore.getState().moveApp("browser", 2)
    })

    fireEvent.contextMenu(apps)
    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.textContent)).toEqual([
      "Close All Windows",
      "Reset Dock Order",
    ])

    await user.click(
      screen.getByRole("menuitem", { name: "Close All Windows" })
    )
    expect(windows()).toEqual([])
    expect(
      screen.queryByRole("dialog", { name: "Applications" })
    ).not.toBeInTheDocument()

    fireEvent.contextMenu(apps)
    await user.click(
      await screen.findByRole("menuitem", { name: "Reset Dock Order" })
    )
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(screen.getByRole("status")).toHaveTextContent("Dock order reset")
  })

  it("opens the applications drawer, pins from it, and launches apps", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    const dock = screen.getByRole("list", { name: "Dock" })

    await user.click(screen.getByRole("button", { name: "Applications" }))
    const dialog = await screen.findByRole("dialog", { name: "Applications" })
    const drawerList = within(dialog).getByRole("listbox", {
      name: "Applications",
    })
    fireEvent.contextMenu(
      within(drawerList).getByRole("option", { name: "Settings" })
    )
    await user.click(
      await screen.findByRole("menuitem", { name: "Pin to Dock" })
    )
    expect(useDockStore.getState().order).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "settings",
    ])
    expect(
      screen.queryByRole("dialog", { name: "Applications" })
    ).not.toBeInTheDocument()
    expect(
      within(dock).getByRole("button", { name: "Settings" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Applications" }))
    const reopened = await screen.findByRole("dialog", {
      name: "Applications",
    })
    await user.click(within(reopened).getByRole("option", { name: "Music" }))
    expect(
      screen.queryByRole("dialog", { name: "Applications" })
    ).not.toBeInTheDocument()
    expect(
      Object.values(useWindowStore.getState().windows).map((win) => win.appId)
    ).toEqual(["music"])
    expect(
      within(dock).getByRole("button", { name: "Music" })
    ).toBeInTheDocument()
  })

  it("renders reorderable items without motion when reduced motion is preferred", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query === "(prefers-reduced-motion: reduce)",
          media: query,
          onchange: null,
          addListener: () => undefined,
          removeListener: () => undefined,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          dispatchEvent: () => false,
        }) as MediaQueryList
    )
    render(<Dock />)

    expect(
      screen
        .getByRole("list", { name: "Dock" })
        .querySelectorAll("[data-dock-app]")
    ).toHaveLength(5)
  })

  it("switches between overlay and in-flow layout with icon size presets", () => {
    const { container } = render(<Dock />)
    const wrapper = container.firstElementChild as HTMLElement
    const finder = screen.getByRole("button", { name: "Finder" })
    const separator = container.querySelector<HTMLElement>(
      "[data-dock-separator]"
    )
    const separatorBar = separator?.querySelector<HTMLElement>(
      '[data-slot="separator"]'
    )
    const separatorExtent = () =>
      parseFloat(separator!.style.height) +
      parseFloat(separator!.style.marginBottom)
    expect(wrapper).toHaveClass("fixed", "inset-x-0", "bottom-3")
    expect(finder).toHaveStyle({ width: "44px", height: "44px" })
    expect(separatorBar).toHaveClass("h-full")
    expect(separator).toHaveStyle({ height: "40px", marginBottom: "4px" })
    expect(separatorExtent()).toBe(44)

    act(() => {
      useDockStore.getState().setAutoHide(false)
    })
    expect(wrapper).toHaveClass("relative", "w-full", "shrink-0")
    expect(wrapper).not.toHaveClass("fixed")

    act(() => {
      useDockStore.getState().setIconSize("small")
    })
    expect(finder).toHaveStyle({ width: "36px", height: "36px" })
    expect(separator).toHaveStyle({ height: "33px", marginBottom: "3px" })
    expect(separatorExtent()).toBe(36)

    act(() => {
      useDockStore.getState().setIconSize("large")
    })
    expect(finder).toHaveStyle({ width: "52px", height: "52px" })
    expect(separator).toHaveStyle({ height: "47px", marginBottom: "5px" })
    expect(separatorExtent()).toBe(52)
  })

  it("tracks pointer movement and resets proximity when leaving", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 100,
      y: 500,
      left: 100,
      top: 500,
      right: 144,
      bottom: 544,
      width: 44,
      height: 44,
      toJSON: () => ({}),
    } as DOMRect)
    const { container } = render(<Dock />)
    const card = container.querySelector("[data-slot=card]")!
    const list = screen.getByRole("list", { name: "Dock" })
    expect(card).toHaveClass("w-fit")
    expect((card as HTMLElement).style.width).toBe("")

    fireEvent.mouseMove(card, { clientX: 122 })
    fireEvent.mouseMove(card)
    fireEvent.mouseLeave(card)
    fireEvent.mouseLeave(list)
  })

  it("hides when a window overlaps, peeks on pointer approach, and resets hidden state", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(360)
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(64)
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 1024,
    })
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 768,
    })
    useWindowStore.getState().openWindow("library")
    const win = windows()[0]
    act(() => {
      useWindowStore.setState((state) => ({
        windows: {
          ...state.windows,
          [win.id]: {
            ...state.windows[win.id],
            x: 400,
            y: 700,
            width: 200,
            height: 60,
          },
        },
      }))
    })
    const { container } = render(<Dock />)
    const card = container.querySelector("[data-slot=card]")!

    expect(card).toHaveAttribute("aria-hidden", "true")
    fireEvent.mouseMove(card, { clientX: 512 })
    expect(card).toHaveAttribute("aria-hidden", "true")

    // Hovering near the dock without reaching the bottom window edge is ignored.
    fireEvent.pointerMove(window, { clientX: 512, clientY: 700 })
    expect(card).toHaveAttribute("aria-hidden", "true")

    fireEvent.pointerMove(window, { clientX: 512, clientY: 760 })
    expect(card).toHaveAttribute("aria-hidden", "false")
    fireEvent.mouseMove(card, { clientX: 500 })
    fireEvent.pointerMove(window, { clientX: 512, clientY: 700 })
    expect(card).toHaveAttribute("aria-hidden", "false")

    fireEvent.pointerMove(window, { clientX: 0, clientY: 0 })
    expect(card).toHaveAttribute("aria-hidden", "true")

    act(() => {
      useDockStore.getState().setAutoHide(false)
    })
    expect(card).toHaveAttribute("aria-hidden", "false")
  })
})
