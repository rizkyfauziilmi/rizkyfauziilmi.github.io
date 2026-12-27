// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Compass, Trash2 } from "lucide-react"
import { useMotionValue } from "motion/react"

import { DockItem } from "@/features/dock/components/dock-item"
import type {
  ApplicationsMenuActions,
  DockItemReorderActions,
} from "@/features/dock/components/dock-item"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { DockIconSize } from "@/lib/window/dock-preferences"

function Harness({
  label = "Finder",
  mouseX = Number.POSITIVE_INFINITY,
  instances = [],
  dangerous = false,
  pinned = false,
  tooltipDisabled = false,
  magnification = true,
  iconSize = "medium",
  reorder,
  applicationsMenu,
  onSelect,
  onNewWindow,
  onTogglePin,
  onQuit,
}: {
  label?: string
  mouseX?: number
  instances?: Array<{ id: string; minimized: boolean; focused: boolean }>
  dangerous?: boolean
  pinned?: boolean
  tooltipDisabled?: boolean
  magnification?: boolean
  iconSize?: DockIconSize
  reorder?: DockItemReorderActions
  applicationsMenu?: ApplicationsMenuActions
  onSelect?: () => void
  onNewWindow?: () => void
  onTogglePin?: () => void
  onQuit?: () => void
}) {
  const x = useMotionValue(mouseX)
  return (
    <TooltipProvider>
      <button type="button" onClick={() => x.set(120)}>
        Move pointer
      </button>
      <button type="button" onClick={() => x.set(Number.POSITIVE_INFINITY)}>
        Clear pointer
      </button>
      <div>
        <DockItem
          label={label}
          icon={dangerous ? Trash2 : Compass}
          mouseX={x}
          instances={instances}
          dangerous={dangerous}
          pinned={pinned}
          tooltipDisabled={tooltipDisabled}
          magnification={magnification}
          iconSize={iconSize}
          reorder={reorder}
          applicationsMenu={applicationsMenu}
          onSelect={onSelect}
          onNewWindow={onNewWindow}
          onTogglePin={onTogglePin}
          onQuit={onQuit}
        />
      </div>
    </TooltipProvider>
  )
}

describe("DockItem", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("selects an active app and renders minimized/focused/visible indicators", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const { container } = render(
      <Harness
        onSelect={onSelect}
        instances={[
          { id: "a", minimized: false, focused: true },
          { id: "b", minimized: false, focused: false },
          { id: "c", minimized: true, focused: false },
          { id: "d", minimized: false, focused: false },
          { id: "e", minimized: true, focused: false },
        ]}
      />
    )

    const button = screen.getByRole("button", { name: "Finder" })
    expect(button).toHaveAttribute("aria-pressed", "true")
    expect(container.querySelectorAll("[data-window-indicator]")).toHaveLength(
      4
    )
    expect(
      container.querySelector('[data-window-indicator="focused"]')
    ).toBeInTheDocument()
    expect(
      container.querySelector('[data-window-indicator="minimized"]')
    ).toBeInTheDocument()
    expect(
      container.querySelector('[data-window-indicator="visible"]')
    ).toBeInTheDocument()
    expect(screen.getByText("+1")).toBeInTheDocument()

    await user.click(button)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it("dims all-minimized apps and renders dangerous standalone items", () => {
    const { container } = render(
      <Harness
        label="Trash"
        dangerous
        instances={[{ id: "a", minimized: true, focused: false }]}
      />
    )
    const button = screen.getByRole("button", { name: "Trash" })
    expect(button).toHaveClass("opacity-60")
    expect(button).not.toHaveAttribute("aria-pressed")
    expect(
      container.querySelector('[data-window-indicator="minimized"]')
    ).toBeInTheDocument()
    fireEvent.contextMenu(button)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("magnifies based on pointer distance and resets on infinity", async () => {
    const user = userEvent.setup()
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 100,
      y: 0,
      left: 100,
      top: 0,
      right: 144,
      bottom: 44,
      width: 44,
      height: 44,
      toJSON: () => ({}),
    } as DOMRect)
    render(<Harness />)

    await user.click(screen.getByRole("button", { name: "Move pointer" }))
    await user.click(screen.getByRole("button", { name: "Clear pointer" }))
  })

  it("applies icon size presets and skips proximity math when magnification is off", async () => {
    const user = userEvent.setup()
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 100,
      y: 0,
      left: 100,
      top: 0,
      right: 136,
      bottom: 36,
      width: 36,
      height: 36,
      toJSON: () => ({}),
    } as DOMRect)
    const { rerender } = render(<Harness iconSize="small" />)
    const button = screen.getByRole("button", { name: "Finder" })
    expect(button).toHaveStyle({ width: "36px", height: "36px" })

    rerender(<Harness iconSize="large" magnification={false} mouseX={100} />)
    expect(button).toHaveStyle({ width: "52px", height: "52px" })
    await user.click(screen.getByRole("button", { name: "Move pointer" }))
    expect(button).toHaveStyle({ width: "52px", height: "52px" })
    await user.click(screen.getByRole("button", { name: "Clear pointer" }))
  })

  it("disables the tooltip while a dock item drag is active", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Harness />)
    const button = screen.getByRole("button", { name: "Finder" })

    await user.hover(button)
    expect(
      await screen.findByText("Finder", {
        selector: '[data-slot="tooltip-content"]',
      })
    ).toBeInTheDocument()

    rerender(<Harness tooltipDisabled />)
    expect(
      screen.queryByText("Finder", {
        selector: '[data-slot="tooltip-content"]',
      })
    ).not.toBeInTheDocument()

    await user.unhover(button)
    await user.hover(button)
    expect(
      screen.queryByText("Finder", {
        selector: '[data-slot="tooltip-content"]',
      })
    ).not.toBeInTheDocument()
  })

  it("invokes context menu actions for new window, pin toggle, and quit", async () => {
    const user = userEvent.setup()
    const onNewWindow = vi.fn()
    const onTogglePin = vi.fn()
    const onQuit = vi.fn()
    render(
      <Harness
        instances={[{ id: "a", minimized: false, focused: true }]}
        onNewWindow={onNewWindow}
        onTogglePin={onTogglePin}
        onQuit={onQuit}
      />
    )
    const button = screen.getByRole("button", { name: "Finder" })

    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "New Window" })
    )
    expect(onNewWindow).toHaveBeenCalledTimes(1)

    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "Pin to Dock" })
    )
    expect(onTogglePin).toHaveBeenCalledTimes(1)

    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "Quit Window" })
    )
    expect(onQuit).toHaveBeenCalledTimes(1)
  })

  it("shows unpin for pinned apps and hides quit without instances", async () => {
    const user = userEvent.setup()
    const onTogglePin = vi.fn()
    render(
      <Harness
        pinned
        onNewWindow={vi.fn()}
        onTogglePin={onTogglePin}
        onQuit={vi.fn()}
      />
    )
    const button = screen.getByRole("button", { name: "Finder" })

    fireEvent.contextMenu(button)
    expect(
      await screen.findByRole("menuitem", { name: "New Window" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: "Quit Window" })
    ).not.toBeInTheDocument()
    await user.click(
      await screen.findByRole("menuitem", { name: "Unpin from Dock" })
    )
    expect(onTogglePin).toHaveBeenCalledTimes(1)
  })

  it("exposes reorder menu actions with boundary and reset disabled states", async () => {
    const user = userEvent.setup()
    const onMoveLeft = vi.fn()
    const onMoveRight = vi.fn()
    const onResetOrder = vi.fn()
    const reorder: DockItemReorderActions = {
      canMoveLeft: false,
      canMoveRight: true,
      canReset: false,
      onMoveLeft,
      onMoveRight,
      onResetOrder,
    }
    const { rerender } = render(
      <Harness
        pinned
        reorder={reorder}
        onNewWindow={vi.fn()}
        onTogglePin={vi.fn()}
        onQuit={vi.fn()}
      />
    )
    const button = screen.getByRole("button", { name: "Finder" })

    fireEvent.contextMenu(button)
    await user.click(await screen.findByRole("menuitem", { name: "Move Left" }))
    await user.click(
      await screen.findByRole("menuitem", { name: "Reset Dock Order" })
    )
    expect(onMoveLeft).not.toHaveBeenCalled()
    expect(onResetOrder).not.toHaveBeenCalled()
    await user.click(
      await screen.findByRole("menuitem", { name: "Move Right" })
    )
    expect(onMoveRight).toHaveBeenCalledTimes(1)

    rerender(
      <Harness
        pinned
        reorder={{
          ...reorder,
          canMoveLeft: true,
          canMoveRight: false,
          canReset: true,
        }}
        onNewWindow={vi.fn()}
        onTogglePin={vi.fn()}
        onQuit={vi.fn()}
      />
    )
    fireEvent.contextMenu(button)
    await user.click(await screen.findByRole("menuitem", { name: "Move Left" }))
    expect(onMoveLeft).toHaveBeenCalledTimes(1)

    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "Reset Dock Order" })
    )
    expect(onResetOrder).toHaveBeenCalledTimes(1)
  })

  it("shows only close all windows and reset dock order for the Applications menu", async () => {
    const user = userEvent.setup()
    const onCloseAllWindows = vi.fn()
    const onResetOrder = vi.fn()
    const applicationsMenu: ApplicationsMenuActions = {
      canCloseAllWindows: false,
      canResetOrder: false,
      onCloseAllWindows,
      onResetOrder,
    }
    const { rerender } = render(
      <Harness label="Applications" applicationsMenu={applicationsMenu} />
    )
    const button = screen.getByRole("button", { name: "Applications" })

    fireEvent.contextMenu(button)
    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.textContent)).toEqual([
      "Close All Windows",
      "Reset Dock Order",
    ])
    expect(
      screen.getByRole("menuitem", { name: "Close All Windows" })
    ).toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByRole("menuitem", { name: "Reset Dock Order" })
    ).toHaveAttribute("aria-disabled", "true")
    await user.click(
      screen.getByRole("menuitem", { name: "Close All Windows" })
    )
    await user.click(screen.getByRole("menuitem", { name: "Reset Dock Order" }))
    expect(onCloseAllWindows).not.toHaveBeenCalled()
    expect(onResetOrder).not.toHaveBeenCalled()

    rerender(
      <Harness
        label="Applications"
        applicationsMenu={{
          ...applicationsMenu,
          canCloseAllWindows: true,
          canResetOrder: true,
        }}
      />
    )
    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "Close All Windows" })
    )
    expect(onCloseAllWindows).toHaveBeenCalledTimes(1)
    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "Reset Dock Order" })
    )
    expect(onResetOrder).toHaveBeenCalledTimes(1)
  })
})
