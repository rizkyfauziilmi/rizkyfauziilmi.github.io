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
export const MUSIC_CREDIT = "HoliznaCC0 — Public Domain Lofi (CC0)"

/** The ten most popular CC0 tracks from the Public Domain Lofi album. */
export const TRACKS: MusicTrack[] = [
  {
    id: "one-night-in-france",
    title: "One Night in France",
    artist: "HoliznaCC0",
    mood: "Rainy Night",
    duration: 194.796,
    src: `${MUSIC_BASE}one-night-in-france.mp3`,
    artwork: {
      from: "#1d2b4f",
      via: "#3f5f99",
      to: "#b7c8ea",
      accent: "#f2d6a2",
    },
  },
  {
    id: "when-time-called-me-darling",
    title: "When Time Called Me Darling",
    artist: "HoliznaCC0",
    mood: "Slow Sunday",
    duration: 215.292,
    src: `${MUSIC_BASE}when-time-called-me-darling.mp3`,
    artwork: {
      from: "#472a3f",
      via: "#9c5879",
      to: "#f0c2c8",
      accent: "#ffe3b3",
    },
  },
  {
    id: "bubbles",
    title: "Bubbles",
    artist: "HoliznaCC0",
    mood: "Soft Focus",
    duration: 147.636,
    src: `${MUSIC_BASE}bubbles.mp3`,
    artwork: {
      from: "#123c45",
      via: "#3f8d92",
      to: "#c1e8dd",
      accent: "#f5eea5",
    },
  },
  {
    id: "tranquil-mindscape",
    title: "Tranquil Mindscape",
    artist: "HoliznaCC0",
    mood: "Deep Calm",
    duration: 153.54,
    src: `${MUSIC_BASE}tranquil-mindscape.mp3`,
    artwork: {
      from: "#203d35",
      via: "#4f7d63",
      to: "#cfe3c3",
      accent: "#e7f0c6",
    },
  },
  {
    id: "waiting-around",
    title: "Waiting Around",
    artist: "HoliznaCC0",
    mood: "Afternoon Drift",
    duration: 151.764,
    src: `${MUSIC_BASE}waiting-around.mp3`,
    artwork: {
      from: "#4d3921",
      via: "#a0784b",
      to: "#f0d8b4",
      accent: "#f7c48b",
    },
  },
  {
    id: "tokyo-sunset",
    title: "Tokyo Sunset",
    artist: "HoliznaCC0",
    mood: "Neon Dusk",
    duration: 138.996,
    src: `${MUSIC_BASE}tokyo-sunset.mp3`,
    artwork: {
      from: "#3c1d4d",
      via: "#a14a86",
      to: "#ffbfa3",
      accent: "#ffe3a8",
    },
  },
  {
    id: "canon-event",
    title: "Canon Event",
    artist: "HoliznaCC0",
    mood: "Nostalgia",
    duration: 153.3,
    src: `${MUSIC_BASE}canon-event.mp3`,
    artwork: {
      from: "#25324d",
      via: "#6478a8",
      to: "#d7d8ee",
      accent: "#ffd1c2",
    },
  },
  {
    id: "still-life",
    title: "Still Life",
    artist: "HoliznaCC0",
    mood: "Quiet Study",
    duration: 134.844,
    src: `${MUSIC_BASE}still-life.mp3`,
    artwork: {
      from: "#323a3a",
      via: "#6d7d78",
      to: "#dbe2da",
      accent: "#f3e7cb",
    },
  },
  {
    id: "warm-fuzz",
    title: "Warm Fuzz",
    artist: "HoliznaCC0",
    mood: "Cozy Tape",
    duration: 172.596,
    src: `${MUSIC_BASE}warm-fuzz.mp3`,
    artwork: {
      from: "#4a2c24",
      via: "#a06046",
      to: "#f2c6a5",
      accent: "#ffe8a9",
    },
  },
  {
    id: "shimmer",
    title: "Shimmer",
    artist: "HoliznaCC0",
    mood: "Late Glow",
    duration: 180.66,
    src: `${MUSIC_BASE}shimmer.mp3`,
    artwork: {
      from: "#1d3d4a",
      via: "#4f92a0",
      to: "#d9f0e7",
      accent: "#fff0b5",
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
