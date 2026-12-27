// @vitest-environment jsdom
import type { ReactNode } from "react"
import { act, render, screen } from "@testing-library/react"

import { Dock } from "@/features/dock/components/dock"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

type DragStartHandler = (event: unknown, info: unknown) => void
type DragEndHandler = (event: { type: string }, info: unknown) => void

const reorderMock = vi.hoisted(() => ({
  group: null as null | {
    values: string[]
    onReorder: (values: string[]) => void
  },
  items: new Map<
    string,
    { onDragStart?: DragStartHandler; onDragEnd?: DragEndHandler }
  >(),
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
    children,
    className,
  }: {
    value: string
    onDragStart?: DragStartHandler
    onDragEnd?: DragEndHandler
    children?: ReactNode
    className?: string
  }) {
    reorderMock.items.set(value, { onDragStart, onDragEnd })
    return createElement("li", { className, "data-dock-app": value }, children)
  }

  return { ...actual, Reorder: { Group, Item } }
})

const movedToEnd = [
  "browser",
  "terminal",
  "code",
  "mail",
  "music",
  "library",
  "finder",
]

function renderedAppIds() {
  return Array.from(document.querySelectorAll("[data-dock-app]")).map((item) =>
    item.getAttribute("data-dock-app")
  )
}

describe("Dock drag wiring", () => {
  afterEach(() => {
    reorderMock.group = null
    reorderMock.items.clear()
  })

  it("previews a drag without persisting, then commits it on drop", () => {
    render(<Dock />)
    expect(renderedAppIds()).toEqual(DEFAULT_DOCK_ORDER)
    expect(reorderMock.group?.values).toEqual(DEFAULT_DOCK_ORDER)

    act(() => reorderMock.items.get("finder")?.onDragStart?.({}, {}))
    act(() => reorderMock.group?.onReorder(movedToEnd))
    expect(renderedAppIds()).toEqual(movedToEnd)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() =>
      reorderMock.items.get("finder")?.onDragEnd?.({ type: "pointerup" }, {})
    )
    expect(useDockStore.getState().order).toEqual(movedToEnd)
    expect(screen.getByRole("status")).toHaveTextContent(
      "Finder moved to position 7 of 7"
    )
  })

  it("reverts the preview when the pointer gesture is cancelled", () => {
    render(<Dock />)
    act(() => reorderMock.items.get("finder")?.onDragStart?.({}, {}))
    act(() => reorderMock.group?.onReorder(movedToEnd))

    act(() =>
      reorderMock.items
        .get("finder")
        ?.onDragEnd?.({ type: "pointercancel" }, {})
    )
    expect(renderedAppIds()).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })
})
