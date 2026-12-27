import { getTrack, MUSIC_CREDIT, TRACK_IDS, TRACKS } from "@/lib/music/tracks"

describe("music catalog", () => {
  it("lists twelve unique local CC0 tracks with metadata", () => {
    expect(TRACKS).toHaveLength(12)
    expect(new Set(TRACK_IDS).size).toBe(12)
    expect(MUSIC_CREDIT).toBe("Open Lo-Fi — Public Domain Lofi (CC0)")

    for (const track of TRACKS) {
      expect(track.title.length).toBeGreaterThan(0)
      expect(track.artist).toBe("Open Lo-Fi")
      expect(track.duration).toBeGreaterThan(0)
      expect(track.src).toMatch(/^\/music\/[\w-]+\.mp3$/)
      expect(track.artwork.from).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it("looks up tracks by id and ignores missing ids", () => {
    expect(getTrack("temple-at-dawn")).toMatchObject({
      title: "Temple at Dawn",
    })
    expect(getTrack(null)).toBeUndefined()
    expect(getTrack(undefined)).toBeUndefined()
    expect(getTrack("")).toBeUndefined()
    expect(getTrack("unknown-track")).toBeUndefined()
  })
})
