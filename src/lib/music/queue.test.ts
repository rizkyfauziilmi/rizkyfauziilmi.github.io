import {
  cycleRepeatMode,
  getNextTrackId,
  getPreviousTrackId,
  isRepeatMode,
  normalizeQueue,
  normalizeRepeatMode,
  restoreCatalogOrder,
  shuffleQueue,
  shuffleQueueForNextCycle,
  shuffleQueueKeepingCurrent,
} from "@/lib/music/queue"
import { TRACK_IDS } from "@/lib/music/tracks"

describe("music queue helpers", () => {
  it("validates, migrates, and cycles repeat modes", () => {
    expect(isRepeatMode("off")).toBe(true)
    expect(isRepeatMode("once")).toBe(true)
    expect(isRepeatMode("full")).toBe(true)
    expect(isRepeatMode("all")).toBe(false)
    expect(isRepeatMode("one")).toBe(false)
    expect(isRepeatMode("other")).toBe(false)
    expect(isRepeatMode(null)).toBe(false)

    expect(normalizeRepeatMode("off")).toBe("off")
    expect(normalizeRepeatMode("once")).toBe("once")
    expect(normalizeRepeatMode("full")).toBe("full")
    expect(normalizeRepeatMode("one")).toBe("full")
    expect(normalizeRepeatMode("all")).toBe("off")
    expect(normalizeRepeatMode("other")).toBe("off")

    expect(cycleRepeatMode("off")).toBe("once")
    expect(cycleRepeatMode("once")).toBe("full")
    expect(cycleRepeatMode("full")).toBe("off")
  })

  it("normalizes untrusted queues and falls back to the full catalog", () => {
    expect(normalizeQueue(undefined)).toEqual(TRACK_IDS)
    expect(normalizeQueue("nope")).toEqual(TRACK_IDS)
    expect(normalizeQueue([])).toEqual(TRACK_IDS)
    expect(normalizeQueue(["missing", 42])).toEqual(TRACK_IDS)
    expect(
      normalizeQueue([
        "temple-at-dawn",
        "temple-at-dawn",
        "missing",
        12,
        "midnight-window-glow",
      ])
    ).toEqual(["temple-at-dawn", "midnight-window-glow"])
  })

  it("shuffles every track with an injectable random source", () => {
    expect(
      shuffleQueue(
        ["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"],
        () => 0
      )
    ).toEqual(["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"])
    expect(
      shuffleQueue(
        ["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"],
        () => 0.999
      )
    ).toEqual(["soft-gold-sky", "midnight-window-glow", "temple-at-dawn"])
    expect(shuffleQueue([], () => 0)).toEqual([])
  })

  it("shuffles while keeping the active track first", () => {
    const queue = [
      "temple-at-dawn",
      "midnight-window-glow",
      "soft-gold-sky",
      "candle-wax-heart",
    ]
    expect(
      shuffleQueueKeepingCurrent(queue, "midnight-window-glow", () => 0)
    ).toEqual([
      "midnight-window-glow",
      "temple-at-dawn",
      "soft-gold-sky",
      "candle-wax-heart",
    ])
    expect(
      shuffleQueueKeepingCurrent(queue, "temple-at-dawn", () => 0.999)
    ).toEqual([
      "temple-at-dawn",
      "candle-wax-heart",
      "soft-gold-sky",
      "midnight-window-glow",
    ])
    // Current id absent (or empty) still shuffles every track.
    expect(shuffleQueueKeepingCurrent(queue, "unknown", () => 0)).toEqual([
      "temple-at-dawn",
      "midnight-window-glow",
      "soft-gold-sky",
      "candle-wax-heart",
    ])
    expect(shuffleQueueKeepingCurrent(queue, "", () => 0.5)).toHaveLength(4)
    expect(shuffleQueueKeepingCurrent([], "temple-at-dawn")).toEqual([])
    expect(shuffleQueueKeepingCurrent([], "")).toEqual([])
  })

  it("builds the next shuffle cycle without repeating the finished track first", () => {
    expect(
      shuffleQueueForNextCycle(
        ["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"],
        "temple-at-dawn",
        () => 0
      )
    ).toEqual(["midnight-window-glow", "temple-at-dawn", "soft-gold-sky"])
    expect(
      shuffleQueueForNextCycle(
        ["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"],
        "midnight-window-glow",
        () => 0
      )
    ).toEqual(["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"])
    expect(
      shuffleQueueForNextCycle(
        ["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"],
        "soft-gold-sky",
        () => 0.999
      )
    ).toEqual(["temple-at-dawn", "midnight-window-glow", "soft-gold-sky"])
    expect(
      shuffleQueueForNextCycle(["temple-at-dawn"], "temple-at-dawn", () => 0)
    ).toEqual(["temple-at-dawn"])
    expect(shuffleQueueForNextCycle([], "temple-at-dawn", () => 0)).toEqual([])
  })

  it("restores catalog order for remaining tracks", () => {
    expect(
      restoreCatalogOrder(["midnight-window-glow", "temple-at-dawn", "missing"])
    ).toEqual(["temple-at-dawn", "midnight-window-glow"])
    expect(restoreCatalogOrder([])).toEqual(TRACK_IDS)
    expect(restoreCatalogOrder(["missing"])).toEqual(TRACK_IDS)
  })

  it("finds the next track and wraps from the last track to the first", () => {
    const queue = ["temple-at-dawn", "midnight-window-glow"]
    expect(getNextTrackId(queue, "temple-at-dawn")).toBe("midnight-window-glow")
    expect(getNextTrackId(queue, "midnight-window-glow")).toBe("temple-at-dawn")
    expect(getNextTrackId(queue, "unknown")).toBe("temple-at-dawn")
    expect(getNextTrackId([], "temple-at-dawn")).toBeNull()
  })

  it("finds the previous track and wraps from the first track to the last", () => {
    const queue = ["temple-at-dawn", "midnight-window-glow"]
    expect(getPreviousTrackId(queue, "midnight-window-glow")).toBe(
      "temple-at-dawn"
    )
    expect(getPreviousTrackId(queue, "temple-at-dawn")).toBe(
      "midnight-window-glow"
    )
    expect(getPreviousTrackId(queue, "unknown")).toBe("midnight-window-glow")
    expect(getPreviousTrackId([], "temple-at-dawn")).toBe("temple-at-dawn")
  })
})
