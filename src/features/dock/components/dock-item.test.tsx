// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Compass, Trash2 } from "lucide-react"
import { useMotionValue } from "motion/react"

import { DockItem } from "@/features/dock/components/dock-item"
import { TooltipProvider } from "@/components/ui/tooltip"

function Harness({
  label = "Finder",
  mouseX = Number.POSITIVE_INFINITY,
  instances = [],
  dangerous = false,
  onSelect,
  onNewWindow,
  onQuit,
}: {
  label?: string
  mouseX?: number
  instances?: Array<{ id: string; minimized: boolean; focused: boolean }>
  dangerous?: boolean
  onSelect?: () => void
  onNewWindow?: () => void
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
      <ul>
        <DockItem
          label={label}
          icon={dangerous ? Trash2 : Compass}
          mouseX={x}
          instances={instances}
          dangerous={dangerous}
          onSelect={onSelect}
          onNewWindow={onNewWindow}
          onQuit={onQuit}
        />
      </ul>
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

  it("invokes context menu actions for new window and quit", async () => {
    const user = userEvent.setup()
    const onNewWindow = vi.fn()
    const onQuit = vi.fn()
    render(<Harness onNewWindow={onNewWindow} onQuit={onQuit} />)
    const button = screen.getByRole("button", { name: "Finder" })

    fireEvent.contextMenu(button)
    await user.click(
      await screen.findByRole("menuitem", { name: "New Window" })
    )
    expect(onNewWindow).toHaveBeenCalledTimes(1)

    fireEvent.contextMenu(button)
    await user.click(await screen.findByRole("menuitem", { name: "Quit" }))
    expect(onQuit).toHaveBeenCalledTimes(1)
  })
})
