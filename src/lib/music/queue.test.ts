import {
  cycleRepeatMode,
  getNextTrackId,
  getPreviousTrackId,
  isRepeatMode,
  normalizeQueue,
  restoreCatalogOrder,
  shuffleQueue,
  shuffleQueueForNextCycle,
  shuffleQueueKeepingCurrent,
} from "@/lib/music/queue"
import { TRACK_IDS } from "@/lib/music/tracks"

describe("music queue helpers", () => {
  it("validates and cycles repeat modes", () => {
    expect(isRepeatMode("off")).toBe(true)
    expect(isRepeatMode("all")).toBe(true)
    expect(isRepeatMode("one")).toBe(true)
    expect(isRepeatMode("other")).toBe(false)
    expect(isRepeatMode(null)).toBe(false)

    expect(cycleRepeatMode("off")).toBe("all")
    expect(cycleRepeatMode("all")).toBe("one")
    expect(cycleRepeatMode("one")).toBe("off")
  })

  it("normalizes untrusted queues and falls back to the full catalog", () => {
    expect(normalizeQueue(undefined)).toEqual(TRACK_IDS)
    expect(normalizeQueue("nope")).toEqual(TRACK_IDS)
    expect(normalizeQueue([])).toEqual(TRACK_IDS)
    expect(normalizeQueue(["missing", 42])).toEqual(TRACK_IDS)
    expect(
      normalizeQueue(["bubbles", "bubbles", "missing", 12, "shimmer"])
    ).toEqual(["bubbles", "shimmer"])
  })

  it("shuffles every track with an injectable random source", () => {
    expect(shuffleQueue(["bubbles", "shimmer", "warm-fuzz"], () => 0)).toEqual([
      "bubbles",
      "shimmer",
      "warm-fuzz",
    ])
    expect(
      shuffleQueue(["bubbles", "shimmer", "warm-fuzz"], () => 0.999)
    ).toEqual(["warm-fuzz", "shimmer", "bubbles"])
    expect(shuffleQueue([], () => 0)).toEqual([])
  })

  it("shuffles while keeping the active track first", () => {
    const queue = ["bubbles", "shimmer", "warm-fuzz", "still-life"]
    expect(shuffleQueueKeepingCurrent(queue, "shimmer", () => 0)).toEqual([
      "shimmer",
      "bubbles",
      "warm-fuzz",
      "still-life",
    ])
    expect(shuffleQueueKeepingCurrent(queue, "bubbles", () => 0.999)).toEqual([
      "bubbles",
      "still-life",
      "warm-fuzz",
      "shimmer",
    ])
    // Current id absent (or empty) still shuffles every track.
    expect(shuffleQueueKeepingCurrent(queue, "unknown", () => 0)).toEqual([
      "bubbles",
      "shimmer",
      "warm-fuzz",
      "still-life",
    ])
    expect(shuffleQueueKeepingCurrent(queue, "", () => 0.5)).toHaveLength(4)
    expect(shuffleQueueKeepingCurrent([], "bubbles")).toEqual([])
    expect(shuffleQueueKeepingCurrent([], "")).toEqual([])
  })

  it("builds the next shuffle cycle without repeating the finished track first", () => {
    expect(
      shuffleQueueForNextCycle(
        ["bubbles", "shimmer", "warm-fuzz"],
        "bubbles",
        () => 0
      )
    ).toEqual(["shimmer", "bubbles", "warm-fuzz"])
    expect(
      shuffleQueueForNextCycle(
        ["bubbles", "shimmer", "warm-fuzz"],
        "shimmer",
        () => 0
      )
    ).toEqual(["bubbles", "shimmer", "warm-fuzz"])
    expect(
      shuffleQueueForNextCycle(
        ["bubbles", "shimmer", "warm-fuzz"],
        "warm-fuzz",
        () => 0.999
      )
    ).toEqual(["bubbles", "shimmer", "warm-fuzz"])
    expect(shuffleQueueForNextCycle(["bubbles"], "bubbles", () => 0)).toEqual([
      "bubbles",
    ])
    expect(shuffleQueueForNextCycle([], "bubbles", () => 0)).toEqual([])
  })

  it("restores catalog order for remaining tracks", () => {
    expect(restoreCatalogOrder(["shimmer", "bubbles", "missing"])).toEqual([
      "bubbles",
      "shimmer",
    ])
    expect(restoreCatalogOrder([])).toEqual(TRACK_IDS)
    expect(restoreCatalogOrder(["missing"])).toEqual(TRACK_IDS)
  })

  it("finds the next track with wrap and end-of-queue handling", () => {
    const queue = ["bubbles", "shimmer"]
    expect(getNextTrackId(queue, "bubbles", false)).toBe("shimmer")
    expect(getNextTrackId(queue, "shimmer", false)).toBeNull()
    expect(getNextTrackId(queue, "shimmer", true)).toBe("bubbles")
    expect(getNextTrackId(queue, "unknown", false)).toBe("bubbles")
    expect(getNextTrackId([], "bubbles", false)).toBeNull()
    expect(getNextTrackId([], "bubbles", true)).toBeNull()
  })

  it("finds the previous track, restarting at the first track without wrap", () => {
    const queue = ["bubbles", "shimmer"]
    expect(getPreviousTrackId(queue, "shimmer", false)).toBe("bubbles")
    expect(getPreviousTrackId(queue, "bubbles", false)).toBe("bubbles")
    expect(getPreviousTrackId(queue, "bubbles", true)).toBe("shimmer")
    expect(getPreviousTrackId(queue, "unknown", false)).toBe("shimmer")
    expect(getPreviousTrackId([], "bubbles", false)).toBe("bubbles")
  })
})
