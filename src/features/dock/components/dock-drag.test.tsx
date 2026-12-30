// @vitest-environment jsdom
import type { ReactNode } from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { Dock } from "@/features/dock/components/dock"
import { DOCK_SEPARATOR_VALUE } from "@/features/dock/hooks/use-dock-reorder"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"
import { useWindowStore } from "@/store/windows"

type DragStartHandler = (event: unknown, info: unknown) => void
type DragEndHandler = (event: { type: string }, info: unknown) => void
type LayoutHandler = () => void

const reorderMock = vi.hoisted(() => ({
  group: null as null | {
    values: string[]
    onReorder: (values: string[]) => void
  },
  items: new Map<
    string,
    {
      onDragStart?: DragStartHandler
      onDragEnd?: DragEndHandler
      onLayoutAnimationStart?: LayoutHandler
      onLayoutAnimationComplete?: LayoutHandler
    }
  >(),
  pointer: null as null | { get: () => number },
}))

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>()
  const { createElement } = await import("react")

  function Group({
    values,
    onReorder,
    children,
    className,
    "aria-label": ariaLabel,
  }: {
    values: string[]
    onReorder: (values: string[]) => void
    children?: ReactNode
    className?: string
    "aria-label"?: string
  }) {
    reorderMock.group = { values, onReorder }
    return createElement("ul", { className, "aria-label": ariaLabel }, children)
  }

  function Item({
    value,
    onDragStart,
    onDragEnd,
    onLayoutAnimationStart,
    onLayoutAnimationComplete,
    children,
    className,
  }: {
    value: string
    onDragStart?: DragStartHandler
    onDragEnd?: DragEndHandler
    onLayoutAnimationStart?: LayoutHandler
    onLayoutAnimationComplete?: LayoutHandler
    children?: ReactNode
    className?: string
  }) {
    reorderMock.items.set(value, {
      onDragStart,
      onDragEnd,
      onLayoutAnimationStart,
      onLayoutAnimationComplete,
    })
    const separator = value === "__dock-separator__"
    return createElement(
      "li",
      {
        className,
        ...(separator
          ? { "data-dock-separator": "" }
          : { "data-dock-app": value }),
      },
      children
    )
  }

  return {
    ...actual,
    useMotionValue: <T,>(initial: T) => {
      const value = actual.useMotionValue(initial)
      if (initial === Number.POSITIVE_INFINITY) {
        reorderMock.pointer = value as unknown as { get: () => number }
      }
      return value
    },
    Reorder: { Group, Item },
  }
})

const movedToEnd = ["browser", "terminal", "code", "mail", "finder"]
const withSeparator = (pinned: string[], unpinned: string[] = []) => [
  ...pinned,
  DOCK_SEPARATOR_VALUE,
  ...unpinned,
]

function renderedAppIds() {
  return Array.from(document.querySelectorAll("[data-dock-app]")).map((item) =>
    item.getAttribute("data-dock-app")
  )
}

describe("Dock drag wiring", () => {
  beforeEach(() => {
    useWindowStore.getState().resetWindows()
  })

  afterEach(() => {
    reorderMock.group = null
    reorderMock.items.clear()
    reorderMock.pointer = null
  })

  it("pauses dock magnification updates while layout animations run", () => {
    const { container } = render(<Dock />)
    const pointer = reorderMock.pointer!
    const card = container.querySelector('[data-slot="card"]')!
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    act(() => {
      reorderMock.items.get("finder")?.onLayoutAnimationStart?.()
      reorderMock.items.get("terminal")?.onLayoutAnimationStart?.()
    })
    fireEvent.mouseMove(card, { clientX: 500 })
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    act(() => reorderMock.items.get("finder")?.onLayoutAnimationComplete?.())
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    act(() => reorderMock.items.get("terminal")?.onLayoutAnimationComplete?.())
    expect(pointer.get()).toBe(500)

    fireEvent.mouseMove(card, { clientX: 540 })
    expect(pointer.get()).toBe(540)
  })

  it("disables and re-enables dock magnification from preferences", () => {
    const { container } = render(<Dock />)
    const pointer = reorderMock.pointer!
    const card = container.querySelector('[data-slot="card"]')!

    fireEvent.mouseMove(card, { clientX: 500 })
    expect(pointer.get()).toBe(500)

    act(() => useDockStore.getState().setMagnification(false))
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    fireEvent.mouseMove(card, { clientX: 540 })
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    act(() => {
      reorderMock.items.get("finder")?.onLayoutAnimationStart?.()
      reorderMock.items.get("finder")?.onLayoutAnimationComplete?.()
    })
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    act(() => useDockStore.getState().setMagnification(true))
    expect(pointer.get()).toBe(540)

    fireEvent.mouseMove(card, { clientX: 560 })
    expect(pointer.get()).toBe(560)
  })

  it("pauses dock magnification while the app drawer is open", () => {
    const { container } = render(<Dock />)
    const pointer = reorderMock.pointer!
    const card = container.querySelector('[data-slot="card"]')!

    fireEvent.mouseMove(card, { clientX: 500 })
    expect(pointer.get()).toBe(500)

    fireEvent.click(screen.getByRole("button", { name: "Applications" }))
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    fireEvent.mouseMove(card, { clientX: 540 })
    expect(pointer.get()).toBe(Number.POSITIVE_INFINITY)

    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(pointer.get()).toBe(540)
  })

  it("hides dock tooltips while an item is being dragged", async () => {
    const user = userEvent.setup()
    render(<Dock />)
    const terminal = screen.getByRole("button", { name: "Terminal" })
    const tooltip = () =>
      screen.queryByText("Terminal", {
        selector: '[data-slot="tooltip-content"]',
      })

    await user.hover(terminal)
    expect(
      await screen.findByText("Terminal", {
        selector: '[data-slot="tooltip-content"]',
      })
    ).toBeInTheDocument()
    await user.unhover(terminal)

    act(() => reorderMock.items.get("finder")?.onDragStart?.({}, {}))
    await user.hover(terminal)
    expect(tooltip()).not.toBeInTheDocument()

    act(() =>
      reorderMock.items.get("finder")?.onDragEnd?.({ type: "pointerup" }, {})
    )
    await user.unhover(terminal)
    await user.hover(terminal)
    expect(tooltip()).toBeInTheDocument()
  })

  it("keeps an item mounted while a drag crosses the pinned boundary", () => {
    act(() => useWindowStore.getState().openWindow("settings"))
    const { container } = render(<Dock />)
    const settings = container.querySelector('[data-dock-app="settings"]')
    expect(settings).not.toBeNull()

    act(() => reorderMock.items.get("settings")?.onDragStart?.({}, {}))
    act(() =>
      reorderMock.group?.onReorder(
        withSeparator([...DEFAULT_DOCK_ORDER, "settings"])
      )
    )
    expect(container.querySelector('[data-dock-app="settings"]')).toBe(settings)
    expect(renderedAppIds()).toEqual([...DEFAULT_DOCK_ORDER, "settings"])

    act(() =>
      reorderMock.group?.onReorder(
        withSeparator(DEFAULT_DOCK_ORDER, ["settings"])
      )
    )
    expect(container.querySelector('[data-dock-app="settings"]')).toBe(settings)
  })

  it("previews a pinned drag without persisting, then commits it on drop", () => {
    render(<Dock />)
    expect(renderedAppIds()).toEqual(DEFAULT_DOCK_ORDER)
    expect(reorderMock.group?.values).toEqual(withSeparator(DEFAULT_DOCK_ORDER))
    expect(
      screen.getByRole("button", { name: "Applications" })
    ).toBeInTheDocument()

    act(() => reorderMock.items.get("finder")?.onDragStart?.({}, {}))
    act(() => reorderMock.group?.onReorder(withSeparator(movedToEnd)))
    expect(renderedAppIds()).toEqual(movedToEnd)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() =>
      reorderMock.items.get("finder")?.onDragEnd?.({ type: "pointerup" }, {})
    )
    expect(useDockStore.getState().order).toEqual(movedToEnd)
    expect(screen.getByRole("status")).toHaveTextContent(
      "Finder moved to position 5 of 5"
    )
  })

  it("reverts the preview when the pointer gesture is cancelled", () => {
    render(<Dock />)
    act(() => reorderMock.items.get("finder")?.onDragStart?.({}, {}))
    act(() => reorderMock.group?.onReorder(withSeparator(movedToEnd)))

    act(() =>
      reorderMock.items
        .get("finder")
        ?.onDragEnd?.({ type: "pointercancel" }, {})
    )
    expect(renderedAppIds()).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })

  it("pins a running unpinned app dragged left across the separator", () => {
    act(() => useWindowStore.getState().openWindow("settings"))
    render(<Dock />)
    expect(renderedAppIds()).toEqual([...DEFAULT_DOCK_ORDER, "settings"])
    expect(reorderMock.group?.values).toEqual(
      withSeparator(DEFAULT_DOCK_ORDER, ["settings"])
    )

    act(() => reorderMock.items.get("settings")?.onDragStart?.({}, {}))
    act(() =>
      reorderMock.group?.onReorder(
        withSeparator([
          "browser",
          "finder",
          "settings",
          "terminal",
          "code",
          "mail",
        ])
      )
    )
    expect(renderedAppIds()).toEqual([
      "browser",
      "finder",
      "settings",
      "terminal",
      "code",
      "mail",
    ])
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() =>
      reorderMock.items.get("settings")?.onDragEnd?.({ type: "pointerup" }, {})
    )
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "finder",
      "settings",
      "terminal",
      "code",
      "mail",
    ])
    expect(screen.getByRole("status")).toHaveTextContent(
      "Settings pinned to position 3 of 6"
    )
  })

  it("unpins a pinned app dragged right across the separator", () => {
    act(() => {
      useWindowStore.getState().openWindow("music")
      useWindowStore.getState().openWindow("mail")
    })
    render(<Dock />)
    expect(renderedAppIds()).toEqual([...DEFAULT_DOCK_ORDER, "music"])
    expect(reorderMock.group?.values).toEqual(
      withSeparator(DEFAULT_DOCK_ORDER, ["music"])
    )

    act(() => reorderMock.items.get("mail")?.onDragStart?.({}, {}))
    act(() =>
      reorderMock.group?.onReorder(
        withSeparator(
          ["browser", "finder", "terminal", "code"],
          ["music", "mail"]
        )
      )
    )
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() =>
      reorderMock.items.get("mail")?.onDragEnd?.({ type: "pointerup" }, {})
    )
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
    ])
    expect(screen.getByRole("status")).toHaveTextContent("Mail unpinned")
    expect(renderedAppIds()).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
      "music",
      "mail",
    ])
  })

  it("unpins a pinned app when the unpinned section is empty", () => {
    render(<Dock />)
    expect(renderedAppIds()).toEqual(DEFAULT_DOCK_ORDER)

    act(() => reorderMock.items.get("mail")?.onDragStart?.({}, {}))
    act(() =>
      reorderMock.group?.onReorder(
        withSeparator(["browser", "finder", "terminal", "code"], ["mail"])
      )
    )
    expect(renderedAppIds()).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
      "mail",
    ])

    act(() =>
      reorderMock.items.get("mail")?.onDragEnd?.({ type: "pointerup" }, {})
    )
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
    ])
    expect(useDockStore.getState().unpinnedOrder).toContain("mail")
    expect(renderedAppIds()).toEqual(["browser", "finder", "terminal", "code"])
    expect(screen.getByRole("status")).toHaveTextContent("Mail unpinned")
  })

  it("reorders running unpinned apps and persists the new order", () => {
    act(() => {
      useWindowStore.getState().openWindow("music")
      useWindowStore.getState().openWindow("settings")
    })
    render(<Dock />)
    expect(renderedAppIds()).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "music",
      "settings",
    ])

    act(() => reorderMock.items.get("settings")?.onDragStart?.({}, {}))
    act(() =>
      reorderMock.group?.onReorder(
        withSeparator(DEFAULT_DOCK_ORDER, ["settings", "music"])
      )
    )
    expect(renderedAppIds()).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "settings",
      "music",
    ])

    act(() =>
      reorderMock.items.get("settings")?.onDragEnd?.({ type: "pointerup" }, {})
    )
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
  })
})
