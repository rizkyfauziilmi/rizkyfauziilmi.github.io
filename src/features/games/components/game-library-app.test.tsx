// @vitest-environment jsdom
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { GameHero } from "@/features/games/components/game-hero"
import { GameLibraryApp } from "@/features/games/components/game-library-app"
import { GameRail } from "@/features/games/components/game-rail"
import { GAME_CATALOG, type SteamGame } from "@/lib/games/catalog"
import { getGameKey } from "@/lib/games/games"
import { useSettingsStore } from "@/store/settings"

const steamGames = GAME_CATALOG.filter(
  (game): game is SteamGame => game.kind === "steam"
)
const arcade = GAME_CATALOG.find((game) => game.kind === "arcade")!

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function mockLocationAssign() {
  const assign = vi.fn()
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: { ...window.location, assign },
  })
  return assign
}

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
      for (const [key, value] of Object.entries({
        fullscreenEnabled: saved.enabled,
        fullscreenElement: saved.element,
        exitFullscreen: saved.exit,
      })) {
        if (value) Object.defineProperty(document, key, value)
        else delete (document as unknown as Record<string, unknown>)[key]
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

describe("GameLibraryApp", () => {
  it("renders the cover rail and selected hero metadata without a collection section", () => {
    render(<GameLibraryApp />)

    expect(
      screen.getByRole("heading", { level: 1, name: "Game Library" })
    ).toBeInTheDocument()

    const rail = screen.getByRole("navigation", { name: "Game library" })
    expect(within(rail).getAllByRole("button")).toHaveLength(
      GAME_CATALOG.length
    )
    for (const game of GAME_CATALOG) {
      expect(
        within(rail).getByRole("button", { name: `Select ${game.title}` })
      ).toBeInTheDocument()
    }

    expect(
      screen.queryByRole("heading", { name: "Favorite games" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("list", { name: "Favorite games" })
    ).not.toBeInTheDocument()

    const selected = GAME_CATALOG[0]
    const hero = screen.getByRole("region", { name: selected.title })
    expect(
      within(hero).getByText(selected.shortDescription)
    ).toBeInTheDocument()
    expect(within(hero).getByText(selected.releaseDate)).toBeInTheDocument()
    for (const genre of selected.genres) {
      expect(within(hero).getByText(genre)).toBeInTheDocument()
    }
    expect(
      within(hero).getByRole("button", { name: "Open in Steam" })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole("button", { name: "Open in Steam" })
    ).toHaveLength(1)
    expect(
      within(rail).getByRole("button", { name: `Select ${selected.title}` })
    ).toHaveAttribute("aria-pressed", "true")
  })

  it("switches the featured game from the rail", async () => {
    const user = userEvent.setup()
    render(<GameLibraryApp />)

    await user.click(
      screen.getByRole("button", { name: `Select ${arcade.title}` })
    )

    const arcadeHero = screen.getByRole("region", {
      name: arcade.title,
    })
    expect(
      within(arcadeHero).getByText(arcade.shortDescription)
    ).toBeInTheDocument()
    expect(within(arcadeHero).getByText("4 mini games")).toBeInTheDocument()
    expect(
      within(arcadeHero).getByRole("button", { name: "Play" })
    ).toBeEnabled()
    expect(
      within(arcadeHero).queryByRole("button", { name: "Open in Steam" })
    ).not.toBeInTheDocument()
    expect(
      within(arcadeHero).getByText("Built in", { selector: "dd" })
    ).toBeInTheDocument()

    const nextGame = steamGames[1]
    await user.click(
      screen.getByRole("button", { name: `Select ${nextGame.title}` })
    )

    const steamHero = screen.getByRole("region", { name: nextGame.title })
    expect(
      within(steamHero).getByText(nextGame.shortDescription)
    ).toBeInTheDocument()
    expect(within(steamHero).getByText("Steam favorite")).toBeInTheDocument()
    expect(
      within(steamHero).getByRole("button", { name: "Open in Steam" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: `Select ${nextGame.title}` })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: `Select ${arcade.title}` })
    ).toHaveAttribute("aria-pressed", "false")
  })

  it("opens the full-screen arcade, exits to the hero, and resumes library browsing", async () => {
    const user = userEvent.setup()
    render(<GameLibraryApp />)

    await user.click(
      screen.getByRole("button", { name: `Select ${arcade.title}` })
    )
    await user.click(
      within(screen.getByRole("region", { name: arcade.title })).getByRole(
        "button",
        { name: "Play" }
      )
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Pocket Arcade" })
    ).toBeInTheDocument()
    expect(screen.getByRole("region", { name: "Pocket Arcade" })).toHaveFocus()
    expect(
      screen.getByRole("heading", { level: 2, name: "Main menu" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "Game library" })
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Exit game" }))
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { level: 1, name: "Pocket Arcade" })
      ).not.toBeInTheDocument()
    })
    expect(
      screen.getByRole("region", { name: arcade.title })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("navigation", { name: "Game library" })
    ).toBeInTheDocument()

    const nextGame = steamGames[1]
    await user.click(
      screen.getByRole("button", { name: `Select ${nextGame.title}` })
    )
    expect(
      screen.getByRole("region", { name: nextGame.title })
    ).toBeInTheDocument()
  })

  it("enters native fullscreen immediately when Play is clicked", async () => {
    const user = userEvent.setup()
    const fullscreen = stubFullscreen()
    try {
      const { container } = render(<GameLibraryApp />)
      await user.click(
        screen.getByRole("button", { name: `Select ${arcade.title}` })
      )
      await user.click(
        within(screen.getByRole("region", { name: arcade.title })).getByRole(
          "button",
          { name: "Play" }
        )
      )

      expect(fullscreen.request).toHaveBeenCalledTimes(1)
      expect(fullscreen.request.mock.contexts[0]).toBe(
        container.firstElementChild
      )
      fullscreen.setElement(container.firstElementChild)
      act(() => {
        document.dispatchEvent(new Event("fullscreenchange"))
      })
      expect(screen.getByText("Native full screen active")).toBeInTheDocument()
      expect(
        screen.getByRole("region", { name: "Pocket Arcade" })
      ).toHaveFocus()

      await user.click(screen.getByRole("button", { name: "Start game" }))
      await screen.findByRole("heading", { level: 2, name: "Choose a game" })
      await user.click(
        screen.getByRole("button", { name: "Play Brick Basher" })
      )
      await screen.findByRole("heading", { level: 2, name: "Brick Basher" })
      await waitFor(() =>
        expect(screen.getByLabelText("Brick Basher mini game")).toHaveFocus()
      )

      await user.click(screen.getByRole("button", { name: "Exit game" }))
      await waitFor(() => {
        expect(
          screen.queryByRole("heading", { level: 1, name: "Pocket Arcade" })
        ).not.toBeInTheDocument()
      })
      expect(fullscreen.exit).toHaveBeenCalledTimes(1)
    } finally {
      fullscreen.restore()
    }
  })

  it("still opens the arcade when native fullscreen is denied", async () => {
    const user = userEvent.setup()
    const fullscreen = stubFullscreen()
    try {
      fullscreen.request.mockRejectedValueOnce(new Error("denied"))
      render(<GameLibraryApp />)
      await user.click(
        screen.getByRole("button", { name: `Select ${arcade.title}` })
      )
      await user.click(
        within(screen.getByRole("region", { name: arcade.title })).getByRole(
          "button",
          { name: "Play" }
        )
      )
      await act(async () => {
        await Promise.resolve()
      })
      expect(
        screen.getByRole("heading", { level: 1, name: "Pocket Arcade" })
      ).toBeInTheDocument()
    } finally {
      fullscreen.restore()
    }
  })

  it("keeps native windowed mode when the preference is windowed", async () => {
    const user = userEvent.setup()
    const fullscreen = stubFullscreen()
    try {
      useSettingsStore.setState({ arcadeDisplayMode: "windowed" })
      render(<GameLibraryApp />)
      await user.click(
        screen.getByRole("button", { name: `Select ${arcade.title}` })
      )
      await user.click(
        within(screen.getByRole("region", { name: arcade.title })).getByRole(
          "button",
          { name: "Play" }
        )
      )
      expect(fullscreen.request).not.toHaveBeenCalled()
      expect(
        screen.getByRole("heading", { level: 2, name: "Main menu" })
      ).toBeInTheDocument()
    } finally {
      fullscreen.restore()
    }
  })

  it("opens Steam with the selected game's validated launch URL", async () => {
    const user = userEvent.setup()
    const assign = mockLocationAssign()
    const game = steamGames[2]
    render(<GameLibraryApp />)

    await user.click(
      screen.getByRole("button", { name: `Select ${game.title}` })
    )
    const hero = screen.getByRole("region", { name: game.title })
    await user.click(
      within(hero).getByRole("button", { name: "Open in Steam" })
    )

    expect(assign).toHaveBeenCalledTimes(1)
    expect(assign).toHaveBeenCalledWith(`steam://rungameid/${game.appId}`)
  })

  it("does not open Steam for an invalid App ID", () => {
    vi.useFakeTimers()
    const assign = mockLocationAssign()
    const invalidGame = { ...steamGames[0], appId: 0 }

    render(<GameHero game={invalidGame} />)
    fireEvent.click(screen.getByRole("button", { name: "Open in Steam" }))
    act(() => {
      vi.advanceTimersByTime(2500)
    })

    expect(assign).not.toHaveBeenCalled()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("shows a Steam store fallback when Steam does not respond", () => {
    vi.useFakeTimers()
    const assign = mockLocationAssign()
    const game = steamGames[0]
    render(<GameHero game={game} />)

    const launchButton = screen.getByRole("button", {
      name: "Open in Steam",
    })
    fireEvent.click(launchButton)
    expect(assign).toHaveBeenCalledWith(`steam://rungameid/${game.appId}`)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()

    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
      vi.advanceTimersByTime(2499)
    })
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    const alert = screen.getByRole("alert")
    expect(within(alert).getByText("Steam didn't open")).toBeInTheDocument()
    expect(
      within(alert).getByText(/Steam may not be installed/)
    ).toBeInTheDocument()
    const storeLink = within(alert).getByRole("link", {
      name: /Open store page/,
    })
    expect(storeLink).toHaveAttribute(
      "href",
      `https://store.steampowered.com/app/${game.appId}/`
    )
    expect(storeLink).toHaveAttribute("target", "_blank")
    expect(storeLink).toHaveAttribute("rel", "noopener noreferrer")

    fireEvent.click(launchButton)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(assign).toHaveBeenCalledTimes(2)
  })

  it("shows the store fallback over local artwork when the hero image fails", () => {
    vi.useFakeTimers()
    mockLocationAssign()
    const game = steamGames[0]
    render(<GameHero game={game} />)

    fireEvent.error(screen.getByRole("img", { name: `${game.title} artwork` }))
    fireEvent.click(screen.getByRole("button", { name: "Open in Steam" }))
    act(() => {
      vi.advanceTimersByTime(2500)
    })

    const alert = screen.getByRole("alert")
    expect(within(alert).getByText("Steam didn't open")).toBeInTheDocument()
    expect(
      within(alert).getByRole("link", { name: /Open store page/ })
    ).toHaveAttribute(
      "href",
      `https://store.steampowered.com/app/${game.appId}/`
    )
  })

  it("shows the fallback immediately when the launch call throws", () => {
    vi.useFakeTimers()
    const assign = mockLocationAssign()
    assign.mockImplementation(() => {
      throw new Error("blocked")
    })
    const game = steamGames[0]
    render(<GameHero game={game} />)

    fireEvent.click(screen.getByRole("button", { name: "Open in Steam" }))

    expect(screen.getByRole("alert")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /Open store page/ })
    ).toHaveAttribute(
      "href",
      `https://store.steampowered.com/app/${game.appId}/`
    )
  })

  it("keeps the fallback hidden when the window loses focus for Steam", () => {
    vi.useFakeTimers()
    mockLocationAssign()
    render(<GameHero game={steamGames[0]} />)

    fireEvent.click(screen.getByRole("button", { name: "Open in Steam" }))
    act(() => {
      window.dispatchEvent(new Event("blur"))
      vi.advanceTimersByTime(2500)
    })

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("keeps the fallback hidden when the tab becomes hidden", () => {
    vi.useFakeTimers()
    mockLocationAssign()
    const visibility = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden")
    render(<GameHero game={steamGames[0]} />)

    fireEvent.click(screen.getByRole("button", { name: "Open in Steam" }))
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
      vi.advanceTimersByTime(2500)
    })

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    visibility.mockRestore()
  })

  it("loads remote hero art and logo and falls back locally on errors", () => {
    const game = steamGames[0]
    const { container } = render(<GameHero game={game} />)

    const artwork = screen.getByRole("img", { name: `${game.title} artwork` })
    expect(artwork.tagName).toBe("IMG")
    expect(artwork).toHaveAttribute("src", game.heroImage)
    expect(artwork).toHaveAttribute("referrerpolicy", "no-referrer")

    const logo = container.querySelector(`img[src="${game.logoImage}"]`)
    expect(logo).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: game.title })
    ).toBeInTheDocument()

    fireEvent.error(artwork)
    const artworkFallback = screen.getByRole("img", {
      name: `${game.title} artwork`,
    })
    expect(artworkFallback.tagName).toBe("DIV")

    fireEvent.error(logo!)
    expect(
      screen.getByRole("heading", { level: 2, name: game.title })
    ).toHaveTextContent(game.title)
  })

  it("uses local hero and title fallbacks when a Steam logo is unavailable", () => {
    const game = steamGames.find((item) => item.logoImage === null)!
    render(<GameHero game={game} />)

    expect(
      screen.getByRole("heading", { level: 2, name: game.title })
    ).toHaveTextContent(game.title)
    expect(
      screen.getByRole("img", { name: `${game.title} artwork` })
    ).toHaveAttribute("src", game.heroImage)
  })

  it("renders remote rail capsules and falls back locally on errors", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const game = steamGames[0]
    render(
      <GameRail
        games={GAME_CATALOG}
        selectedKey={getGameKey(game)}
        onSelect={onSelect}
      />
    )

    const capsule = screen.getByRole("img", { name: `${game.title} capsule` })
    expect(capsule.tagName).toBe("IMG")
    expect(capsule).toHaveAttribute("src", game.capsuleImage)
    fireEvent.error(capsule)
    expect(
      screen.getByRole("img", { name: `${game.title} capsule` }).tagName
    ).toBe("DIV")

    expect(
      screen.getByRole("img", { name: `${arcade.title} capsule` }).tagName
    ).toBe("DIV")

    await user.click(
      screen.getByRole("button", { name: `Select ${arcade.title}` })
    )
    expect(onSelect).toHaveBeenCalledWith(arcade)
  })
})
