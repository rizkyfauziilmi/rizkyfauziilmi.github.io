/** Visual palette used by the procedural artwork for a track. */
export type MusicArtworkPalette = {
  from: string
  via: string
  to: string
  accent: string
}

/** Metadata for one locally hosted music track. Audio lives in `public/music/`. */
export type MusicTrack = {
  id: string
  title: string
  artist: string
  mood: string
  duration: number
  src: string
  artwork: MusicArtworkPalette
}

const MUSIC_BASE = `${import.meta.env.BASE_URL}music/`

/** Credit shown in the Music app for the CC0 source album. */
export const MUSIC_CREDIT = "Open Lo-Fi — Public Domain Lofi (CC0)"

/** Twelve curated CC0 tracks from the Open Lo-Fi collection. */
export const TRACKS: MusicTrack[] = [
  {
    id: "bells-before-sunrise",
    title: "Bells Before Sunrise",
    artist: "Open Lo-Fi",
    mood: "Zen Dawn",
    duration: 139.992,
    src: `${MUSIC_BASE}bells-before-sunrise.mp3`,
    artwork: {
      from: "#2b2145",
      via: "#8a5a7a",
      to: "#f6d7a8",
      accent: "#fff0c2",
    },
  },
  {
    id: "temple-at-dawn",
    title: "Temple at Dawn",
    artist: "Open Lo-Fi",
    mood: "Morning Stillness",
    duration: 114.24,
    src: `${MUSIC_BASE}temple-at-dawn.mp3`,
    artwork: {
      from: "#1f3a3a",
      via: "#5d8a7a",
      to: "#d9e8d0",
      accent: "#f2e3b0",
    },
  },
  {
    id: "lemonade-film-grain",
    title: "Lemonade Film Grain",
    artist: "Open Lo-Fi",
    mood: "Summer Haze",
    duration: 109.992,
    src: `${MUSIC_BASE}lemonade-film-grain.mp3`,
    artwork: {
      from: "#5a3318",
      via: "#c98a4b",
      to: "#ffe3a6",
      accent: "#fff3c4",
    },
  },
  {
    id: "cafe-da-tarde",
    title: "Cafe Da Tarde",
    artist: "Open Lo-Fi",
    mood: "Afternoon Bossa",
    duration: 109.512,
    src: `${MUSIC_BASE}cafe-da-tarde.mp3`,
    artwork: {
      from: "#4a2c22",
      via: "#b56b4c",
      to: "#f5d4b3",
      accent: "#ffe9bd",
    },
  },
  {
    id: "soft-gold-sky",
    title: "Soft Gold Sky",
    artist: "Open Lo-Fi",
    mood: "Golden Hour",
    duration: 142.944,
    src: `${MUSIC_BASE}soft-gold-sky.mp3`,
    artwork: {
      from: "#4a3420",
      via: "#c78d4a",
      to: "#ffe0a3",
      accent: "#fff2c9",
    },
  },
  {
    id: "mirrorball-slow-roll",
    title: "Mirrorball Slow Roll",
    artist: "Open Lo-Fi",
    mood: "Retro Groove",
    duration: 138.672,
    src: `${MUSIC_BASE}mirrorball-slow-roll.mp3`,
    artwork: {
      from: "#3a1f45",
      via: "#a05a9c",
      to: "#f3c4e0",
      accent: "#ffe6a8",
    },
  },
  {
    id: "velvet-cigarette-haze",
    title: "Velvet Cigarette Haze",
    artist: "Open Lo-Fi",
    mood: "Smoky Lounge",
    duration: 152.352,
    src: `${MUSIC_BASE}velvet-cigarette-haze.mp3`,
    artwork: {
      from: "#2a2733",
      via: "#6f6278",
      to: "#d8c9c0",
      accent: "#f5c98d",
    },
  },
  {
    id: "candle-wax-heart",
    title: "Candle Wax Heart",
    artist: "Open Lo-Fi",
    mood: "Warm Slow Jam",
    duration: 166.032,
    src: `${MUSIC_BASE}candle-wax-heart.mp3`,
    artwork: {
      from: "#3f1f2b",
      via: "#9a4f5c",
      to: "#f2c3b8",
      accent: "#ffe2a8",
    },
  },
  {
    id: "porcelain-heartbeat",
    title: "Porcelain Heartbeat",
    artist: "Open Lo-Fi",
    mood: "Soft Heartbeat",
    duration: 115.152,
    src: `${MUSIC_BASE}porcelain-heartbeat.mp3`,
    artwork: {
      from: "#2a3340",
      via: "#6f8296",
      to: "#dfe6ec",
      accent: "#f7c9c2",
    },
  },
  {
    id: "midnight-window-glow",
    title: "Midnight Window Glow",
    artist: "Open Lo-Fi",
    mood: "Late Night Glow",
    duration: 135.24,
    src: `${MUSIC_BASE}midnight-window-glow.mp3`,
    artwork: {
      from: "#142140",
      via: "#3d5a8c",
      to: "#b9cbe8",
      accent: "#ffd48a",
    },
  },
  {
    id: "2-am-debug-loop",
    title: "2 AM Debug Loop",
    artist: "Open Lo-Fi",
    mood: "Midnight Code",
    duration: 117.84,
    src: `${MUSIC_BASE}2-am-debug-loop.mp3`,
    artwork: {
      from: "#10262b",
      via: "#2f6b66",
      to: "#b8e0d0",
      accent: "#8ef5c4",
    },
  },
  {
    id: "blue-below-the-surface",
    title: "Blue Below the Surface",
    artist: "Open Lo-Fi",
    mood: "Deep Drift",
    duration: 177.792,
    src: `${MUSIC_BASE}blue-below-the-surface.mp3`,
    artwork: {
      from: "#0f2840",
      via: "#2f6f95",
      to: "#b7e0ef",
      accent: "#ffe4a8",
    },
  },
]

/** Ordered ids of every catalog track. */
export const TRACK_IDS: string[] = TRACKS.map((track) => track.id)

/** Looks up a catalog track by id, returning `undefined` for unknown ids. */
export function getTrack(
  id: string | null | undefined
): MusicTrack | undefined {
  if (!id) return undefined
  return TRACKS.find((track) => track.id === id)
}
