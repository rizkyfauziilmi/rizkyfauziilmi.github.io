import { z } from "zod"

import type { Game } from "@/lib/games/catalog"

const requiredTextSchema = z.string().trim().min(1)

const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), {
    message: "Expected an HTTPS URL",
  })

const steamGameSchema = z.object({
  kind: z.literal("steam"),
  appId: z.number().int().positive(),
  title: requiredTextSchema,
  headerImage: httpsUrlSchema,
  heroImage: httpsUrlSchema,
  capsuleImage: httpsUrlSchema,
  logoImage: httpsUrlSchema.nullable(),
  shortDescription: requiredTextSchema,
  genres: z.array(requiredTextSchema).min(1),
  releaseDate: requiredTextSchema,
})

const placeholderGameSchema = z.object({
  kind: z.literal("placeholder"),
  title: requiredTextSchema,
  shortDescription: requiredTextSchema,
  genres: z.array(requiredTextSchema).min(1),
  releaseDate: requiredTextSchema,
})

/** Validates the static Game Library catalog and its unique Steam App IDs. */
export const gameCatalogSchema = z
  .array(z.discriminatedUnion("kind", [steamGameSchema, placeholderGameSchema]))
  .superRefine((games, ctx) => {
    const seen = new Set<number>()
    for (const [index, game] of games.entries()) {
      if (game.kind !== "steam") continue
      if (seen.has(game.appId)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate Steam App ID: ${game.appId}`,
          path: [index, "appId"],
        })
      }
      seen.add(game.appId)
    }
  })

function isValidSteamAppId(appId: number) {
  return Number.isSafeInteger(appId) && appId > 0
}

/**
 * Builds the native Steam launch URL for a valid App ID.
 * Returns null for invalid IDs so callers never hand off malformed URLs.
 */
export function buildSteamRunUrl(appId: number): string | null {
  if (!isValidSteamAppId(appId)) return null
  return `steam://rungameid/${appId}`
}

/**
 * Builds the Steam store page URL for a valid App ID.
 * Used as a browser fallback when the native Steam launch does not respond.
 */
export function buildSteamStoreUrl(appId: number): string | null {
  if (!isValidSteamAppId(appId)) return null
  return `https://store.steampowered.com/app/${appId}/`
}

/** Returns a stable React key and selection id for a catalog entry. */
export function getGameKey(game: Game): string {
  return game.kind === "steam"
    ? `steam-${game.appId}`
    : `placeholder-${game.title}`
}
