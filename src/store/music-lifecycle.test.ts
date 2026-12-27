// @vitest-environment jsdom
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useAuthStore } from "@/store/auth"
import { useSessionStore } from "@/store/session"
import { TRACKS, TRACK_IDS } from "@/lib/music/tracks"
import { useWindowStore } from "@/store/windows"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"
const PASSWORD_PROOF = { method: "password", password: "rizky0806" } as const

const engineMock = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  seekTo: vi.fn(),
  getCurrentTime: vi.fn(),
  setGain: vi.fn(),
  getGain: vi.fn(() => 1),
  setListeners: vi.fn(),
  dispose: vi.fn(),
  getAudioGraph: vi.fn(() => null),
}))

vi.mock("@/lib/music/engine", () => ({ musicEngine: engineMock }))

const first = TRACKS[0]
const second = TRACKS[1]

function windowsForMusic() {
  return Object.values(useWindowStore.getState().windows).filter(
    (win) => win.appId === "music"
  )
}

describe("Music window and playback lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
    engineMock.getCurrentTime.mockReturnValue(null)
  })

  it("opens or focuses an existing Music window, restoring it if minimized", () => {
    expect(useMusicStore.getState().active).toBe(false)
    useWindowStore.getState().openOrFocusApp("music")
    expect(useMusicStore.getState().active).toBe(true)
    expect(windowsForMusic()).toHaveLength(1)
    const win = windowsForMusic()[0]
    expect(win?.minimized).toBe(false)

    useWindowStore.getState().openOrFocusApp("music")
    expect(windowsForMusic()).toHaveLength(1)
    expect(useWindowStore.getState().focusedId).toBe(win?.id)

    // Another window takes focus, then Music refocuses.
    useWindowStore.getState().openWindow("finder")
    expect(useWindowStore.getState().focusedId).not.toBe(win?.id)
    useWindowStore.getState().openOrFocusApp("music")
    expect(useWindowStore.getState().focusedId).toBe(win?.id)

    if (!win) throw new Error("missing music window")
    useWindowStore.getState().minimizeWindow(win.id)
    expect(useWindowStore.getState().windows[win.id].minimized).toBe(true)

    useWindowStore.getState().openOrFocusApp("music")
    const restored = useWindowStore.getState().windows[win.id]
    expect(restored.minimized).toBe(false)
    expect(useWindowStore.getState().focusedId).toBe(win.id)
  })

  it("focuses the highest duplicate when opening an existing app", () => {
    useWindowStore.getState().openWindow("finder")
    useWindowStore.getState().openWindow("finder")
    const [first, second] = Object.values(useWindowStore.getState().windows)
    expect(first.id).not.toBe(second.id)

    useWindowStore.getState().focusWindow(first.id)
    useWindowStore.getState().openOrFocusApp("finder")
    expect(useWindowStore.getState().focusedId).toBe(first.id)

    useWindowStore.getState().focusWindow(second.id)
    useWindowStore.getState().openOrFocusApp("finder")
    expect(useWindowStore.getState().focusedId).toBe(second.id)
  })

  it("stops playback and resets the queue when quitting Music", () => {
    useWindowStore.getState().openOrFocusApp("music")
    useWindowStore.getState().openWindow("finder")
    const finder = Object.values(useWindowStore.getState().windows).find(
      (win) => win.appId === "finder"
    )!
    const finderBefore = { ...finder }
    useMusicStore.setState({
      queue: [second.id],
      currentId: second.id,
      position: 42,
      shuffle: true,
      repeat: "full",
      playerVolume: 35,
    })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 42,
      duration: second.duration,
      repeatOnceConsumed: true,
    })

    useWindowStore.getState().quitApp("music")
    expect(windowsForMusic()).toHaveLength(0)
    expect(useWindowStore.getState().windows).toEqual({
      [finder.id]: finderBefore,
    })
    expect(useWindowStore.getState().focusedId).toBe(finder.id)
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
      duration: first.duration,
      error: null,
      repeatOnceConsumed: false,
    })
    expect(useMusicStore.getState()).toMatchObject({
      active: false,
      queue: TRACK_IDS,
      currentId: TRACK_IDS[0],
      position: 0,
      shuffle: false,
      repeat: "off",
      playerVolume: 35,
    })
    expect(useMusicStore.getState()).not.toHaveProperty("repeatOnceConsumed")
  })

  it("closes every Music window and refocuses the top remaining window", () => {
    useWindowStore.getState().openWindow("finder")
    const finder = Object.values(useWindowStore.getState().windows).find(
      (win) => win.appId === "finder"
    )!
    useWindowStore.getState().openWindow("browser")
    useWindowStore.getState().openOrFocusApp("music")
    useWindowStore.getState().openWindow("music")
    const browser = Object.values(useWindowStore.getState().windows).find(
      (win) => win.appId === "browser"
    )!
    expect(windowsForMusic()).toHaveLength(2)

    useWindowStore.getState().quitApp("music")
    expect(windowsForMusic()).toHaveLength(0)
    expect(useWindowStore.getState().windows[finder.id]).toBeDefined()
    expect(useWindowStore.getState().windows[browser.id]).toBeDefined()
    expect(useWindowStore.getState().focusedId).toBe(browser.id)
  })

  it("stops playback when quitting Music without any window", () => {
    useMusicStore.setState({
      active: true,
      queue: [second.id],
      currentId: second.id,
      position: 42,
      shuffle: true,
      repeat: "full",
      playerVolume: 35,
    })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 42,
      duration: second.duration,
      repeatOnceConsumed: true,
    })

    useWindowStore.getState().quitApp("music")
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
      duration: first.duration,
      error: null,
    })
    expect(useMusicStore.getState()).toMatchObject({
      active: false,
      queue: TRACK_IDS,
      currentId: TRACK_IDS[0],
      position: 0,
      shuffle: false,
      repeat: "off",
      playerVolume: 35,
    })
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)
    expect(useWindowStore.getState().windows).toEqual({})
  })

  it("pauses on lock while preserving position and resets on logout/shutdown", async () => {
    useWindowStore.getState().openOrFocusApp("music")
    useMusicStore.setState({ position: 30, currentId: second.id })
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 30 })
    engineMock.getCurrentTime.mockReturnValue(31.5)
    engineMock.pause.mockClear()

    useSessionStore.getState().lock()
    expect(useSessionStore.getState().screen).toBe("lock")
    expect(engineMock.pause).toHaveBeenCalledTimes(1)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 31.5,
    })
    expect(useMusicStore.getState().position).toBe(31.5)
    expect(useMusicStore.getState().currentId).toBe(second.id)

    await useSessionStore.getState().unlock(PASSWORD_PROOF)
    useSessionStore.getState().logout()
    expect(windowsForMusic()).toHaveLength(0)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
    })
    expect(useMusicStore.getState()).toMatchObject({
      active: false,
      currentId: first.id,
      position: 0,
      queue: TRACK_IDS,
    })

    await useSessionStore.getState().unlock(PASSWORD_PROOF)
    useWindowStore.getState().openOrFocusApp("music")
    useMusicStore.setState({ currentId: second.id, position: 20 })
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 20 })
    useSessionStore.getState().shutdown()
    expect(windowsForMusic()).toHaveLength(0)
    expect(useMusicStore.getState()).toMatchObject({
      active: false,
      currentId: first.id,
      position: 0,
    })
  })

  it("resets playback when resetting windows directly", () => {
    useWindowStore.getState().openOrFocusApp("music")
    useMusicStore.setState({
      queue: [second.id],
      currentId: second.id,
      position: 15,
      shuffle: true,
      repeat: "once",
    })
    useMusicPlaybackStore.setState({
      status: "loading",
      currentTime: 15,
      repeatOnceConsumed: true,
    })
    engineMock.pause.mockClear()

    useWindowStore.getState().resetWindows()
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicStore.getState()).toMatchObject({
      active: false,
      queue: TRACK_IDS,
      currentId: first.id,
      position: 0,
      shuffle: false,
      repeat: "off",
    })
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      repeatOnceConsumed: false,
    })
  })
})
