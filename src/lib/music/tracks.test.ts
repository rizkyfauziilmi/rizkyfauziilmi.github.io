import { getTrack, MUSIC_CREDIT, TRACK_IDS, TRACKS } from "@/lib/music/tracks"

describe("music catalog", () => {
  it("lists ten unique local CC0 tracks with metadata", () => {
    expect(TRACKS).toHaveLength(10)
    expect(new Set(TRACK_IDS).size).toBe(10)
    expect(MUSIC_CREDIT).toBe("HoliznaCC0 — Public Domain Lofi (CC0)")

    for (const track of TRACKS) {
      expect(track.title.length).toBeGreaterThan(0)
      expect(track.artist).toBe("HoliznaCC0")
      expect(track.duration).toBeGreaterThan(0)
      expect(track.src).toMatch(/^\/music\/[\w-]+\.mp3$/)
      expect(track.artwork.from).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it("looks up tracks by id and ignores missing ids", () => {
    expect(getTrack("bubbles")).toMatchObject({ title: "Bubbles" })
    expect(getTrack(null)).toBeUndefined()
    expect(getTrack(undefined)).toBeUndefined()
    expect(getTrack("")).toBeUndefined()
    expect(getTrack("unknown-track")).toBeUndefined()
  })
})
