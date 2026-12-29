import { GAME_CATALOG, type PlaceholderGame } from "@/lib/games/catalog"
import {
  buildSteamRunUrl,
  buildSteamStoreUrl,
  gameCatalogSchema,
  getGameKey,
} from "@/lib/games/games"

const FAVORITE_APP_IDS = [
  289650, 1868140, 3320, 412830, 413150, 206440, 447040, 433340, 620, 1057090,
  550, 33100, 200260, 48000, 2835570, 1222140, 242760,
]

const validSteamGame = {
  kind: "steam" as const,
  appId: 620,
  title: "Portal 2",
  headerImage: "https://cdn.example.com/portal-2.jpg",
  heroImage: "https://cdn.example.com/portal-2-hero.jpg",
  capsuleImage: "https://cdn.example.com/portal-2-capsule.jpg",
  logoImage: "https://cdn.example.com/portal-2-logo.png",
  shortDescription: "Think with portals.",
  genres: ["Action"],
  releaseDate: "18 Apr, 2011",
}

describe("game catalog", () => {
  it("contains the curated Steam favorites plus one placeholder", () => {
    expect(gameCatalogSchema.safeParse(GAME_CATALOG).success).toBe(true)
    expect(GAME_CATALOG).toHaveLength(FAVORITE_APP_IDS.length + 1)

    const steamGames = GAME_CATALOG.filter((game) => game.kind === "steam")
    expect(steamGames.map((game) => game.appId).sort()).toEqual(
      [...FAVORITE_APP_IDS].sort()
    )
    expect(
      GAME_CATALOG.filter((game) => game.kind === "placeholder")
    ).toHaveLength(1)

    for (const game of steamGames) {
      expect(game.headerImage).toMatch(/^https:\/\//)
      expect(game.heroImage).toMatch(/^https:\/\//)
      expect(game.capsuleImage).toMatch(/^https:\/\//)
      expect(
        game.logoImage === null || game.logoImage.startsWith("https://")
      ).toBe(true)
      expect(game.shortDescription.length).toBeGreaterThan(0)
      expect(game.genres.length).toBeGreaterThan(0)
      expect(game.releaseDate.length).toBeGreaterThan(0)
    }

    expect(steamGames.filter((game) => game.logoImage === null)).toHaveLength(1)
  })

  it("accepts nullable logos and rejects malformed artwork", () => {
    expect(
      gameCatalogSchema.safeParse([{ ...validSteamGame, logoImage: null }])
        .success
    ).toBe(true)
    expect(
      gameCatalogSchema.safeParse([
        { ...validSteamGame, heroImage: "http://cdn.example.com/hero.jpg" },
      ]).success
    ).toBe(false)
    expect(
      gameCatalogSchema.safeParse([
        {
          ...validSteamGame,
          capsuleImage: "http://cdn.example.com/capsule.jpg",
        },
      ]).success
    ).toBe(false)
    expect(
      gameCatalogSchema.safeParse([
        { ...validSteamGame, logoImage: "http://cdn.example.com/logo.png" },
      ]).success
    ).toBe(false)
  })

  it("rejects duplicate Steam App IDs", () => {
    const result = gameCatalogSchema.safeParse([validSteamGame, validSteamGame])
    expect(result.success).toBe(false)
  })

  it("rejects malformed fields", () => {
    expect(
      gameCatalogSchema.safeParse([{ ...validSteamGame, appId: 0 }]).success
    ).toBe(false)
    expect(
      gameCatalogSchema.safeParse([{ ...validSteamGame, title: " " }]).success
    ).toBe(false)
    expect(
      gameCatalogSchema.safeParse([{ ...validSteamGame, genres: [] }]).success
    ).toBe(false)
    expect(
      gameCatalogSchema.safeParse([
        { ...validSteamGame, headerImage: "http://cdn.example.com/portal.jpg" },
      ]).success
    ).toBe(false)
    expect(
      gameCatalogSchema.safeParse([{ ...validSteamGame, releaseDate: "" }])
        .success
    ).toBe(false)
  })
})

describe("buildSteamRunUrl", () => {
  it("builds native launch URLs for valid App IDs", () => {
    expect(buildSteamRunUrl(620)).toBe("steam://rungameid/620")
  })

  it("returns null for invalid App IDs", () => {
    expect(buildSteamRunUrl(0)).toBeNull()
    expect(buildSteamRunUrl(-620)).toBeNull()
    expect(buildSteamRunUrl(620.5)).toBeNull()
    expect(buildSteamRunUrl(Number.NaN)).toBeNull()
    expect(buildSteamRunUrl(Number.POSITIVE_INFINITY)).toBeNull()
    expect(buildSteamRunUrl(Number.MAX_SAFE_INTEGER + 1)).toBeNull()
  })
})

describe("buildSteamStoreUrl", () => {
  it("builds store page URLs for valid App IDs", () => {
    expect(buildSteamStoreUrl(620)).toBe(
      "https://store.steampowered.com/app/620/"
    )
  })

  it("returns null for invalid App IDs", () => {
    expect(buildSteamStoreUrl(0)).toBeNull()
    expect(buildSteamStoreUrl(-620)).toBeNull()
    expect(buildSteamStoreUrl(620.5)).toBeNull()
    expect(buildSteamStoreUrl(Number.NaN)).toBeNull()
    expect(buildSteamStoreUrl(Number.POSITIVE_INFINITY)).toBeNull()
    expect(buildSteamStoreUrl(Number.MAX_SAFE_INTEGER + 1)).toBeNull()
  })
})

describe("getGameKey", () => {
  it("returns stable ids for Steam and placeholder entries", () => {
    expect(getGameKey(validSteamGame)).toBe("steam-620")
    const placeholder: PlaceholderGame = {
      kind: "placeholder",
      title: "Placeholder Game",
      shortDescription: "Coming soon.",
      genres: ["Arcade"],
      releaseDate: "TBA",
    }
    expect(getGameKey(placeholder)).toBe("placeholder-Placeholder Game")
  })
})
