// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"

import { AppWindow } from "@/features/window-manager/components/app-window"
import type { AppId } from "@/lib/window/apps"
import type { Bounds } from "@/lib/window/window-geometry"
import { useWindowStore } from "@/store/windows"

const bounds: Bounds = { left: 0, top: 0, width: 1280, height: 720 }

function openWindow(appId: AppId = "library") {
  useWindowStore.getState().openWindow(appId)
  return Object.values(useWindowStore.getState().windows).at(-1)!
}

function renderWindow(
  appId: AppId = "library",
  overrides: {
    focused?: boolean
    interacting?: boolean
    interactionCursor?: string
    children?: ReactNode
  } = {}
) {
  const win = openWindow(appId)
  const view = render(
    <AppWindow
      win={win}
      bounds={bounds}
      focused={overrides.focused ?? true}
      interacting={overrides.interacting ?? false}
      interactionCursor={overrides.interactionCursor}
    >
      {overrides.children}
    </AppWindow>
  )
  return { ...view, win }
}

describe("AppWindow", () => {
  it("renders a dialog with title, controls, children, and resize handles", () => {
    const { container, win } = renderWindow("library", {
      children: <p>Window content</p>,
    })

    expect(screen.getByRole("dialog", { name: win.title })).toBeInTheDocument()
    expect(screen.getByText(win.title)).toBeInTheDocument()
    expect(screen.getByText("Window content")).toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(3)
    expect(container.querySelectorAll('div[aria-hidden="true"]')).toHaveLength(
      8
    )
    expect(screen.queryByText("Drag me")).not.toBeInTheDocument()
  })

  it("shows an empty state and hides resize handles when maximized", () => {
    const win = openWindow("library")
    useWindowStore.getState().toggleMaximize(win.id)
    const maximized = useWindowStore.getState().windows[win.id]
    const { container } = render(
      <AppWindow
        win={maximized}
        bounds={bounds}
        focused={false}
        interacting={false}
      />
    )

    expect(screen.getAllByText(maximized.title)).toHaveLength(2)
    expect(screen.getByRole("button", { name: "Restore" })).toBeInTheDocument()
    expect(container.querySelectorAll('div[aria-hidden="true"]')).toHaveLength(
      0
    )
  })

  it("draws the focus ring above window content and updates it on focus change", () => {
    const { rerender, win } = renderWindow("library", {
      children: <p>Window content</p>,
    })
    const dialog = screen.getByRole("dialog", { name: win.title })
    const getRing = () =>
      dialog.querySelector('[data-slot="window-focus-ring"]')

    expect(getRing()).toHaveClass(
      "pointer-events-none",
      "absolute",
      "inset-0",
      "z-50",
      "ring-1",
      "ring-inset",
      "ring-primary/40"
    )

    rerender(
      <AppWindow
        win={win}
        bounds={bounds}
        focused={false}
        interacting={false}
      />
    )
    expect(getRing()).toHaveClass("ring-foreground/10")
    expect(getRing()).not.toHaveClass("ring-primary/40")
  })

  it("disables content pointer events and shows the interaction cursor", () => {
    const { container } = renderWindow("library", {
      interacting: true,
      interactionCursor: "ew-resize",
      children: <p>Window content</p>,
    })

    expect(screen.getByText("Window content").parentElement).toHaveClass(
      "pointer-events-none"
    )
    expect(
      container.querySelector('div[style*="ew-resize"]')
    ).toBeInTheDocument()
  })

  it("disables pointer events on the empty state while interacting", () => {
    const { container } = renderWindow("library", {
      interacting: true,
      interactionCursor: "grabbing",
    })

    expect(container.querySelector('[data-slot="empty"]')).toHaveClass(
      "pointer-events-none"
    )
  })

  it("focuses on pointer capture, maximizes on title double-click, and invokes controls", async () => {
    const user = userEvent.setup()
    const { win } = renderWindow("library", { children: <p>Content</p> })
    const dialog = screen.getByRole("dialog", { name: win.title })

    useWindowStore.setState({ focusedId: null })
    fireEvent.pointerDown(dialog)
    expect(useWindowStore.getState().focusedId).toBe(win.id)

    fireEvent.doubleClick(screen.getByText(win.title))
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)

    await user.click(screen.getByRole("button", { name: "Maximize" }))
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)

    await user.click(screen.getByRole("button", { name: "Minimize" }))
    expect(useWindowStore.getState().windows[win.id].minimized).toBe(true)

    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(useWindowStore.getState().windows[win.id]).toBeUndefined()
  })
})
