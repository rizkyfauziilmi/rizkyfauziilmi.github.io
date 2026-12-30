// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { GameArcade } from "@/features/games/components/arcade/game-arcade"
import { ARCADE_OPTIONS } from "@/features/games/components/arcade/arcade-games"
import { useSettingsStore } from "@/store/settings"

function stubFullscreen() {
  let element: Element | null = null
  const request = vi.fn(() => Promise.resolve())
  const exit = vi.fn(() => {
    element = null
    return Promise.resolve()
  })
  const saved = {
    enabled: Object.getOwnPropertyDescriptor(document, "fullscreenEnabled"),
    element: Object.getOwnPropertyDescriptor(document, "fullscreenElement"),
    exit: Object.getOwnPropertyDescriptor(document, "exitFullscreen"),
    request: Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "requestFullscreen"
    ),
  }

  Object.defineProperty(document, "fullscreenEnabled", {
    configurable: true,
    value: true,
  })
  Object.defineProperty(document, "fullscreenElement", {
    configurable: true,
    get: () => element,
  })
  Object.defineProperty(document, "exitFullscreen", {
    configurable: true,
    value: exit,
  })
  Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
    configurable: true,
    value: request,
  })

  return {
    request,
    exit,
    setElement: (next: Element | null) => {
      element = next
    },
    restore: () => {
      if (saved.enabled) {
        Object.defineProperty(document, "fullscreenEnabled", saved.enabled)
      } else {
        delete (document as unknown as Record<string, unknown>)
          .fullscreenEnabled
      }
      if (saved.element) {
        Object.defineProperty(document, "fullscreenElement", saved.element)
      } else {
        delete (document as unknown as Record<string, unknown>)
          .fullscreenElement
      }
      if (saved.exit) {
        Object.defineProperty(document, "exitFullscreen", saved.exit)
      } else {
        delete (document as unknown as Record<string, unknown>).exitFullscreen
      }
      if (saved.request) {
        Object.defineProperty(
          HTMLElement.prototype,
          "requestFullscreen",
          saved.request
        )
      } else {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>)
          .requestFullscreen
      }
    },
  }
}

let restoreFullscreen: (() => void) | undefined

afterEach(() => {
  restoreFullscreen?.()
  restoreFullscreen = undefined
  vi.restoreAllMocks()
})

async function openSettings(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Settings" }))
  await screen.findByRole("heading", { level: 2, name: "Settings" })
}

describe("GameArcade", () => {
  it("navigates from the main menu through previews and plays every game", async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()
    const { container } = render(<GameArcade onExit={onExit} />)
    const region = screen.getByRole("region", { name: "Pocket Arcade" })
    expect(region).toHaveFocus()

    expect(
      screen.getByRole("heading", { level: 1, name: "Pocket Arcade" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Main menu" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Start game" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Exit game" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Start game" }))
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    expect(region).toHaveFocus()

    expect(container.querySelectorAll("[data-arcade-preview]")).toHaveLength(
      ARCADE_OPTIONS.length
    )
    for (const option of ARCADE_OPTIONS) {
      expect(
        screen.getByRole("button", { name: `Play ${option.title}` })
      ).toBeInTheDocument()
    }

    for (const option of ARCADE_OPTIONS) {
      await user.click(
        screen.getByRole("button", { name: `Play ${option.title}` })
      )
      await screen.findByRole("heading", { level: 2, name: option.title })
      expect(
        screen.getByText(`Now playing · ${option.title}`)
      ).toBeInTheDocument()
      const game = screen.getByLabelText(`${option.title} mini game`)
      await waitFor(() =>
        expect(game).toContainElement(document.activeElement as HTMLElement)
      )

      await user.click(screen.getByRole("button", { name: "Back to games" }))
      await screen.findByRole("heading", { level: 2, name: "Choose a game" })
      expect(region).toHaveFocus()
    }

    await user.click(screen.getByRole("button", { name: "Back" }))
    await screen.findByRole("heading", { level: 2, name: "Main menu" })

    await user.click(screen.getByRole("button", { name: "Exit game" }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it("updates display mode and animation settings", async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()
    render(<GameArcade onExit={onExit} />)

    await openSettings(user)
    const windowed = screen.getByRole("button", { name: "Windowed" })
    const fullscreen = screen.getByRole("button", { name: "Full screen" })
    const animations = screen.getByRole("switch", { name: "Animations" })
    expect(fullscreen).toHaveAttribute("aria-pressed", "true")
    expect(windowed).toHaveAttribute("aria-pressed", "false")
    expect(animations).toBeChecked()
    expect(
      screen.getByText(/Native full screen is not available/)
    ).toBeInTheDocument()

    await user.click(windowed)
    expect(windowed).toHaveAttribute("aria-pressed", "true")
    expect(useSettingsStore.getState().arcadeDisplayMode).toBe("windowed")

    await user.click(fullscreen)
    expect(fullscreen).toHaveAttribute("aria-pressed", "true")
    expect(useSettingsStore.getState().arcadeDisplayMode).toBe("fullscreen")

    await user.click(animations)
    expect(animations).not.toBeChecked()
    expect(useSettingsStore.getState().arcadeAnimations).toBe(false)

    await user.click(screen.getByRole("button", { name: "Back" }))
    await screen.findByRole("heading", { level: 2, name: "Main menu" })
    await user.click(screen.getByRole("button", { name: "Settings" }))
    await screen.findByRole("heading", { level: 2, name: "Settings" })
    await user.click(screen.getByRole("switch", { name: "Animations" }))
    expect(useSettingsStore.getState().arcadeAnimations).toBe(true)
  })

  it("toggles native fullscreen from settings and exits fullscreen with the game", async () => {
    const user = userEvent.setup()
    const fullscreen = stubFullscreen()
    restoreFullscreen = fullscreen.restore
    const onExit = vi.fn()
    render(<GameArcade onExit={onExit} />)
    const region = screen.getByRole("region", { name: "Pocket Arcade" })

    await openSettings(user)
    expect(
      screen.queryByText(/Native full screen is not available/)
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Windowed" }))
    await user.click(screen.getByRole("button", { name: "Full screen" }))
    expect(fullscreen.request).toHaveBeenCalledTimes(1)
    fullscreen.setElement(region)
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })
    expect(screen.getByText("Native full screen active")).toBeInTheDocument()
    expect(region).toHaveFocus()

    await user.click(screen.getByRole("button", { name: "Full screen" }))
    expect(fullscreen.request).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Windowed" }))
    expect(fullscreen.exit).toHaveBeenCalledTimes(1)
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })

    await user.click(screen.getByRole("button", { name: "Full screen" }))
    fullscreen.setElement(region)
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })
    fireEvent.keyDown(window, { key: "Escape" })
    expect(onExit).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Exit game" }))
    expect(fullscreen.exit).toHaveBeenCalledTimes(2)
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it("focuses the active game whenever native fullscreen is entered", async () => {
    const user = userEvent.setup()
    const fullscreen = stubFullscreen()
    restoreFullscreen = fullscreen.restore
    const onExit = vi.fn()
    render(<GameArcade onExit={onExit} />)
    const region = screen.getByRole("region", { name: "Pocket Arcade" })

    await user.click(screen.getByRole("button", { name: "Start game" }))
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    await user.click(screen.getByRole("button", { name: "Play Brick Basher" }))
    await screen.findByRole("heading", { level: 2, name: "Brick Basher" })
    const game = screen.getByLabelText("Brick Basher mini game")
    await waitFor(() => expect(game).toHaveFocus())

    const back = screen.getByRole("button", { name: "Back to games" })
    back.focus()
    fullscreen.setElement(region)
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })
    expect(game).toHaveFocus()

    fullscreen.setElement(null)
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })
    fireEvent.keyDown(window, { key: "Escape" })
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })

    fullscreen.setElement(region)
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })
    expect(region).toHaveFocus()
    await user.click(screen.getByRole("button", { name: "Play Merge 2048" }))
    await screen.findByRole("heading", { level: 2, name: "Merge 2048" })
    await waitFor(() =>
      expect(screen.getByLabelText("Merge 2048 mini game")).toHaveFocus()
    )
  })

  it("ignores rejected fullscreen requests and exit failures", async () => {
    const user = userEvent.setup()
    const fullscreen = stubFullscreen()
    restoreFullscreen = fullscreen.restore
    const onExit = vi.fn()
    fullscreen.request.mockRejectedValueOnce(new Error("denied"))
    render(<GameArcade onExit={onExit} />)

    await openSettings(user)
    await user.click(screen.getByRole("button", { name: "Windowed" }))
    await user.click(screen.getByRole("button", { name: "Full screen" }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(
      screen.getByRole("heading", { level: 2, name: "Settings" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Windowed" }))
    await user.click(screen.getByRole("button", { name: "Full screen" }))
    fullscreen.setElement(screen.getByRole("region", { name: "Pocket Arcade" }))
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"))
    })
    fullscreen.exit.mockRejectedValueOnce(new Error("blocked"))
    await user.click(screen.getByRole("button", { name: "Exit game" }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it("uses Escape to move back between pages or exit from the main menu", async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()
    render(<GameArcade onExit={onExit} />)

    fireEvent.keyDown(window, { key: "a" })
    expect(onExit).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Start game" }))
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })

    fireEvent.keyDown(window, { key: "Escape" })
    await screen.findByRole("heading", { level: 2, name: "Main menu" })
    expect(onExit).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Start game" }))
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    await user.click(screen.getByRole("button", { name: "Play Brick Basher" }))
    await screen.findByRole("heading", { level: 2, name: "Brick Basher" })

    fireEvent.keyDown(window, { key: "Escape" })
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    expect(onExit).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: "Escape" })
    await screen.findByRole("heading", { level: 2, name: "Main menu" })

    await openSettings(user)
    fireEvent.keyDown(window, { key: "Escape" })
    await screen.findByRole("heading", { level: 2, name: "Main menu" })

    fireEvent.keyDown(window, { key: "Escape" })
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it("keeps the Escape listener stable and uses the latest exit handler", () => {
    const onExit = vi.fn()
    const nextExit = vi.fn()
    const addListener = vi.spyOn(window, "addEventListener")
    const { rerender } = render(<GameArcade onExit={onExit} />)
    addListener.mockClear()

    rerender(<GameArcade onExit={nextExit} />)
    expect(
      addListener.mock.calls.filter(([type]) => type === "keydown")
    ).toHaveLength(0)

    fireEvent.keyDown(window, { key: "Escape" })
    expect(nextExit).toHaveBeenCalledTimes(1)
    expect(onExit).not.toHaveBeenCalled()
  })

  it("shows the windowed preference and allows exiting from the game header", async () => {
    const user = userEvent.setup()
    useSettingsStore.setState({ arcadeDisplayMode: "windowed" })
    const onExit = vi.fn()
    render(<GameArcade onExit={onExit} />)

    expect(screen.getByText("Windowed")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Start game" }))
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    const headerExit = screen.getByRole("button", { name: "Exit game" })
    await user.click(headerExit)
    expect(onExit).toHaveBeenCalledTimes(1)
  })
})
