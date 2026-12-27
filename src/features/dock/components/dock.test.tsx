// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { Dock } from "@/features/dock/components/dock"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"
import { useWindowStore } from "@/store/windows"

const defaultLabels = [
  "Browser",
  "Finder",
  "Terminal",
  "Code",
  "Mail",
  "Music",
  "Library",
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

  it("renders every app and toggles its window minimized and focused", async () => {
    const user = userEvent.setup()
    render(<Dock />)

    const list = screen.getByRole("list", { name: "Dock" })
    expect(list).toBeInTheDocument()
    expect(
      within(list)
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"))
    ).toEqual(defaultLabels)
    expect(
      screen.queryByRole("button", { name: "Settings" })
    ).not.toBeInTheDocument()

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
    await user.click(await screen.findByRole("menuitem", { name: "Quit" }))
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
      "Finder",
      "Browser",
      "Terminal",
      "Code",
      "Mail",
      "Music",
      "Library",
      "Trash",
    ])
    expect(useDockStore.getState().order).toEqual([
      "finder",
      "browser",
      "terminal",
      "code",
      "mail",
      "music",
      "library",
    ])
    expect(screen.getByRole("status")).toHaveTextContent(
      "Finder moved to position 1 of 7"
    )

    fireEvent.contextMenu(screen.getByRole("button", { name: "Finder" }))
    expect(
      await screen.findByRole("menuitem", { name: "Move Left" })
    ).toHaveAttribute("aria-disabled", "true")
    await user.click(screen.getByRole("menuitem", { name: "Move Right" }))
    expect(labels()).toEqual(defaultLabels)
    expect(screen.getByRole("status")).toHaveTextContent(
      "Finder moved to position 2 of 7"
    )

    fireEvent.contextMenu(screen.getByRole("button", { name: "Finder" }))
    await user.click(
      await screen.findByRole("menuitem", { name: "Move Right" })
    )

    fireEvent.contextMenu(screen.getByRole("button", { name: "Library" }))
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
    ).toHaveLength(7)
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
  })
})
