// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { GameHero } from "@/features/games/components/game-hero"
import { GameLibraryApp } from "@/features/games/components/game-library-app"
import { GameRail } from "@/features/games/components/game-rail"
import { GAME_CATALOG, type SteamGame } from "@/lib/games/catalog"
import { getGameKey } from "@/lib/games/games"

const steamGames = GAME_CATALOG.filter(
  (game): game is SteamGame => game.kind === "steam"
)
const placeholder = GAME_CATALOG.find((game) => game.kind === "placeholder")!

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
      screen.getByRole("button", { name: `Select ${placeholder.title}` })
    )

    const placeholderHero = screen.getByRole("region", {
      name: placeholder.title,
    })
    expect(
      within(placeholderHero).getByText(placeholder.shortDescription)
    ).toBeInTheDocument()
    expect(within(placeholderHero).getByText("Coming soon")).toBeInTheDocument()
    expect(
      within(placeholderHero).getByRole("button", { name: "Play" })
    ).toBeDisabled()
    expect(
      within(placeholderHero).queryByRole("button", { name: "Open in Steam" })
    ).not.toBeInTheDocument()
    expect(
      within(placeholderHero).getByText("TBA", { selector: "dd" })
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
      screen.getByRole("button", { name: `Select ${placeholder.title}` })
    ).toHaveAttribute("aria-pressed", "false")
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
      screen.getByRole("img", { name: `${placeholder.title} capsule` }).tagName
    ).toBe("DIV")

    await user.click(
      screen.getByRole("button", { name: `Select ${placeholder.title}` })
    )
    expect(onSelect).toHaveBeenCalledWith(placeholder)
  })
})
