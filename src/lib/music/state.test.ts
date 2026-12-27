import { formatMusicTime } from "@/lib/music/format"
import {
  DEFAULT_PLAYER_VOLUME,
  clampPosition,
  createInitialMusicState,
  normalizeMusicState,
} from "@/lib/music/state"
import { TRACK_IDS } from "@/lib/music/tracks"
import {
  effectiveVolumeGain,
  sanitizeVolume,
  spectrumGainScale,
} from "@/lib/music/volume"

describe("music formatting and volume helpers", () => {
  it("formats durations with floor and clamps invalid times", () => {
    expect(formatMusicTime(0)).toBe("0:00")
    expect(formatMusicTime(61.99)).toBe("1:01")
    expect(formatMusicTime(3661.5)).toBe("1:01:01")
    expect(formatMusicTime(-5)).toBe("0:00")
    expect(formatMusicTime(Number.NaN)).toBe("0:00")
    expect(formatMusicTime(Number.POSITIVE_INFINITY)).toBe("0:00")
  })

  it("sanitizes volumes and computes combined squared gain", () => {
    expect(sanitizeVolume(50.4, 10)).toBe(50)
    expect(sanitizeVolume(-10, 10)).toBe(0)
    expect(sanitizeVolume(120, 10)).toBe(100)
    expect(sanitizeVolume("50", 10)).toBe(10)
    expect(sanitizeVolume(Number.NaN, 10)).toBe(10)
    expect(sanitizeVolume(Number.POSITIVE_INFINITY, 10)).toBe(10)

    expect(effectiveVolumeGain(100, 100)).toBe(1)
    expect(effectiveVolumeGain(50, 50)).toBeCloseTo(0.0625)
    expect(effectiveVolumeGain(0, 100)).toBe(0)
    expect(effectiveVolumeGain(Number.NaN, 100)).toBe(0)
  })

  it("keeps equalizer bars full except near silence or mute", () => {
    expect(spectrumGainScale(1)).toBe(1)
    expect(spectrumGainScale(0.1)).toBe(1)
    expect(spectrumGainScale(0.02)).toBe(1)
    expect(spectrumGainScale(0.01)).toBeCloseTo(0.5)
    expect(spectrumGainScale(0)).toBe(0)
    expect(spectrumGainScale(-1)).toBe(0)
    expect(spectrumGainScale(Number.NaN)).toBe(0)
  })

  it("clamps playback positions to the track duration", () => {
    expect(clampPosition(12.345, 100)).toBe(12.35)
    expect(clampPosition(-4, 100)).toBe(0)
    expect(clampPosition(200, 100)).toBe(100)
    expect(clampPosition(Number.NaN, 100)).toBe(0)
    expect(clampPosition(10, -5)).toBe(0)
  })
})

describe("music state normalization", () => {
  it("creates fresh initial state with the full catalog and default volume", () => {
    expect(createInitialMusicState()).toEqual({
      active: false,
      queue: TRACK_IDS,
      currentId: TRACK_IDS[0],
      position: 0,
      shuffle: false,
      repeat: "off",
      playerVolume: DEFAULT_PLAYER_VOLUME,
    })
  })

  it("sanitizes persisted state, ignores legacy EQ, and falls back for invalid input", () => {
    expect(normalizeMusicState(null)).toEqual(createInitialMusicState())
    expect(normalizeMusicState("bad")).toEqual(createInitialMusicState())

    const normalized = normalizeMusicState({
      active: true,
      queue: [
        "midnight-window-glow",
        "2-am-debug-loop",
        "midnight-window-glow",
        "missing",
      ],
      currentId: "midnight-window-glow",
      position: 999,
      shuffle: true,
      repeat: "once",
      playerVolume: 150,
      equalizer: { preset: "warm" },
    })
    expect(normalized).toEqual({
      active: true,
      queue: ["midnight-window-glow", "2-am-debug-loop"],
      currentId: "midnight-window-glow",
      position: 135.24,
      shuffle: true,
      repeat: "once",
      playerVolume: 100,
    })
    expect(normalizeMusicState({ repeat: "one" }).repeat).toBe("full")
    expect(normalizeMusicState({ repeat: "all" }).repeat).toBe("off")

    const fallbackCurrent = normalizeMusicState({
      queue: ["2-am-debug-loop", "midnight-window-glow"],
      currentId: "unknown",
      position: "ten",
      repeat: "bogus",
      playerVolume: "loud",
    })
    expect(fallbackCurrent).toMatchObject({
      queue: ["2-am-debug-loop", "midnight-window-glow"],
      currentId: "2-am-debug-loop",
      position: 0,
      shuffle: false,
      repeat: "off",
      playerVolume: DEFAULT_PLAYER_VOLUME,
    })

    const invalidQueue = normalizeMusicState({ queue: ["missing"] })
    expect(invalidQueue.queue).toEqual(TRACK_IDS)
    expect(invalidQueue.currentId).toBe(TRACK_IDS[0])
  })
})
