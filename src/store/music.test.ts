// @vitest-environment jsdom
import { TRACK_IDS, TRACKS } from "@/lib/music/tracks"
import { useMusicStore } from "@/store/music"

const first = TRACKS[0]
const second = TRACKS[1]
const third = TRACKS[2]

describe("useMusicStore", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it("starts inactive with the full queue, first track, and default volume", () => {
    const state = useMusicStore.getState()
    expect(state.active).toBe(false)
    expect(state.queue).toEqual(TRACK_IDS)
    expect(state.currentId).toBe(first.id)
    expect(state.position).toBe(0)
    expect(state.shuffle).toBe(false)
    expect(state.repeat).toBe("off")
    expect(state.playerVolume).toBe(100)
    expect(state).not.toHaveProperty("equalizer")
  })

  it("selects tracks, appends missing tracks to the queue, and clamps positions", () => {
    useMusicStore.getState().setCurrentTrack("unknown")
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(useMusicStore.getState().active).toBe(false)

    useMusicStore.getState().setCurrentTrack("shimmer", 9999)
    expect(useMusicStore.getState().active).toBe(true)
    expect(useMusicStore.getState().currentId).toBe("shimmer")
    expect(useMusicStore.getState().position).toBe(TRACKS[9].duration)
    expect(useMusicStore.getState().queue).toContain("shimmer")

    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
    })
    useMusicStore.getState().setCurrentTrack(third.id, -4)
    expect(useMusicStore.getState().queue).toEqual([
      first.id,
      second.id,
      third.id,
    ])
    expect(useMusicStore.getState().position).toBe(0)

    // Already queued tracks do not duplicate.
    useMusicStore.getState().setCurrentTrack(second.id, 12.345)
    expect(useMusicStore.getState().queue).toEqual([
      first.id,
      second.id,
      third.id,
    ])
    expect(useMusicStore.getState().position).toBe(12.35)
  })

  it("updates positions, ignores invalid tracks/no-ops, and clamps to the track", () => {
    useMusicStore.getState().setPosition(10.555)
    expect(useMusicStore.getState().position).toBe(10.56)
    useMusicStore.getState().setPosition(10.56)
    expect(useMusicStore.getState().position).toBe(10.56)

    useMusicStore.getState().setPosition(9999)
    expect(useMusicStore.getState().position).toBe(first.duration)

    useMusicStore.getState().setPosition(Number.NaN)
    expect(useMusicStore.getState().position).toBe(0)

    useMusicStore.setState({ currentId: "unknown" })
    useMusicStore.getState().setPosition(20)
    expect(useMusicStore.getState().position).toBe(0)
  })

  it("shuffles around the current track and restores catalog order", () => {
    useMusicStore.setState({
      queue: [first.id, second.id, third.id],
      currentId: second.id,
    })
    useMusicStore.getState().toggleShuffle(() => 0)
    expect(useMusicStore.getState().shuffle).toBe(true)
    expect(useMusicStore.getState().queue).toEqual([
      second.id,
      first.id,
      third.id,
    ])

    useMusicStore.getState().toggleShuffle()
    expect(useMusicStore.getState().shuffle).toBe(false)
    expect(useMusicStore.getState().queue).toEqual([
      first.id,
      second.id,
      third.id,
    ])
  })

  it("reshuffles the queue for a new cycle only when shuffle is active", () => {
    useMusicStore.setState({
      queue: [first.id, second.id, third.id],
      currentId: first.id,
      shuffle: true,
    })
    useMusicStore.getState().reshuffleQueueForNextCycle(() => 0)
    expect(useMusicStore.getState().queue).toEqual([
      second.id,
      first.id,
      third.id,
    ])

    // Turning shuffle off keeps the current queue untouched.
    useMusicStore.setState({ shuffle: false })
    const ordered = useMusicStore.getState().queue
    useMusicStore.getState().reshuffleQueueForNextCycle(() => 0)
    expect(useMusicStore.getState().queue).toBe(ordered)

    // Single-track queues have no alternative order.
    useMusicStore.setState({
      shuffle: true,
      queue: [first.id],
      currentId: first.id,
    })
    useMusicStore.getState().reshuffleQueueForNextCycle(() => 0)
    expect(useMusicStore.getState().queue).toEqual([first.id])
  })

  it("cycles repeat modes and clears the Loop 1 marker on changes", () => {
    useMusicStore.setState({ repeatOnceConsumed: true })
    useMusicStore.getState().cycleRepeat()
    expect(useMusicStore.getState()).toMatchObject({
      repeat: "once",
      repeatOnceConsumed: false,
    })
    useMusicStore.setState({ repeatOnceConsumed: true })
    useMusicStore.getState().cycleRepeat()
    expect(useMusicStore.getState()).toMatchObject({
      repeat: "full",
      repeatOnceConsumed: false,
    })
    useMusicStore.getState().cycleRepeat()
    expect(useMusicStore.getState()).toMatchObject({
      repeat: "off",
      repeatOnceConsumed: false,
    })

    useMusicStore.getState().markRepeatOnceConsumed()
    expect(useMusicStore.getState().repeatOnceConsumed).toBe(true)
    const consumed = useMusicStore.getState()
    useMusicStore.getState().markRepeatOnceConsumed()
    expect(useMusicStore.getState()).toBe(consumed)

    useMusicStore.getState().setCurrentTrack(second.id)
    expect(useMusicStore.getState().repeatOnceConsumed).toBe(false)
  })

  it("sanitizes player volume updates and skips unchanged values", () => {
    useMusicStore.getState().setPlayerVolume(45.4)
    expect(useMusicStore.getState().playerVolume).toBe(45)
    useMusicStore.getState().setPlayerVolume(45)
    expect(useMusicStore.getState().playerVolume).toBe(45)
    useMusicStore.getState().setPlayerVolume(150)
    expect(useMusicStore.getState().playerVolume).toBe(100)
    useMusicStore.getState().setPlayerVolume(-2)
    expect(useMusicStore.getState().playerVolume).toBe(0)
    useMusicStore.getState().setPlayerVolume(Number.NaN)
    expect(useMusicStore.getState().playerVolume).toBe(100)
  })

  it("activates once and resets playback while keeping player volume", () => {
    useMusicStore.getState().activate()
    expect(useMusicStore.getState().active).toBe(true)
    const activated = useMusicStore.getState()
    useMusicStore.getState().activate()
    expect(useMusicStore.getState()).toBe(activated)

    useMusicStore.setState((state) => ({
      queue: [second.id, third.id],
      currentId: third.id,
      position: 42,
      shuffle: true,
      repeat: "full",
      repeatOnceConsumed: true,
      playerVolume: 33,
      setCurrentTrack: state.setCurrentTrack,
    }))
    useMusicStore.getState().resetPlayback()
    expect(useMusicStore.getState()).toMatchObject({
      active: false,
      queue: TRACK_IDS,
      currentId: TRACK_IDS[0],
      position: 0,
      shuffle: false,
      repeat: "off",
      repeatOnceConsumed: false,
      playerVolume: 33,
    })
  })

  it("merges normalized persisted state on rehydration", async () => {
    window.localStorage.setItem(
      "music",
      JSON.stringify({
        state: {
          active: true,
          queue: ["shimmer", "shimmer", "missing"],
          currentId: "shimmer",
          position: 999,
          shuffle: true,
          repeat: "one",
          playerVolume: 200,
          equalizer: {
            enabled: true,
            preset: "custom",
            preamp: 0,
            gains: [0, 0, 0, 0, 0, 0, 0, 0],
          },
        },
        version: 0,
      })
    )
    await useMusicStore.persist.rehydrate()
    expect(useMusicStore.getState()).toMatchObject({
      active: true,
      queue: ["shimmer"],
      currentId: "shimmer",
      position: TRACKS[9].duration,
      shuffle: true,
      repeat: "full",
      repeatOnceConsumed: false,
      playerVolume: 100,
    })
    expect(useMusicStore.getState()).not.toHaveProperty("equalizer")

    window.localStorage.setItem(
      "music",
      JSON.stringify({ state: "corrupt", version: 0 })
    )
    await useMusicStore.persist.rehydrate()
    expect(useMusicStore.getState().queue).toEqual(TRACK_IDS)
    expect(useMusicStore.getState().currentId).toBe(TRACK_IDS[0])
    expect(useMusicStore.getState().active).toBe(false)
  })

  it("persists only state fields", () => {
    useMusicStore.getState().activate()
    useMusicStore.getState().setPlayerVolume(25)
    const stored = JSON.parse(window.localStorage.getItem("music") ?? "{}")
    expect(stored.state.active).toBe(true)
    expect(stored.state.playerVolume).toBe(25)
    expect(stored.state).not.toHaveProperty("activate")
    expect(stored.state).not.toHaveProperty("setPlayerVolume")
    expect(stored.state).not.toHaveProperty("equalizer")
  })
})
