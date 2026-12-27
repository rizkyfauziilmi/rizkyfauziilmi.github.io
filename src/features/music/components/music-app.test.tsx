// @vitest-environment jsdom
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { MusicApp } from "@/features/music/components/music-app"
import { MUSIC_CREDIT, TRACKS, TRACK_IDS } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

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

let observers: Array<{
  callback: ResizeObserverCallback
  instance: ResizeObserver
  observe: ReturnType<typeof vi.fn>
  disconnect: ReturnType<typeof vi.fn>
}> = []

class MockResizeObserver implements ResizeObserver {
  callback: ResizeObserverCallback
  disconnect = vi.fn()
  observe = vi.fn()
  unobserve = vi.fn()

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    observers.push({
      callback,
      instance: this,
      observe: this.observe,
      disconnect: this.disconnect,
    })
  }
}

function resize(width: number | null) {
  const observer = observers.find((entry) =>
    entry.observe.mock.calls.some(
      ([target]: unknown[]) =>
        target instanceof HTMLElement &&
        target.className.includes("@container/music")
    )
  )
  expect(observer).toBeDefined()
  act(() => {
    observer?.callback(
      width === null
        ? []
        : ([{ contentRect: { width } }] as unknown as ResizeObserverEntry[]),
      observer.instance
    )
  })
}

function player(): HTMLElement {
  return screen.getByRole("contentinfo", { name: "Media player" })
}

describe("MusicApp", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    observers = []
    vi.stubGlobal("ResizeObserver", MockResizeObserver)
    engineMock.play.mockResolvedValue(undefined)
    engineMock.getCurrentTime.mockReturnValue(null)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("renders the track list as main content with the global footer player", async () => {
    const user = userEvent.setup()
    render(<MusicApp />)
    expect(useMusicStore.getState().active).toBe(true)

    expect(
      screen.getByRole("region", { name: "Browse tracks" })
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Browse" })).toBeInTheDocument()
    const catalog = screen.getByRole("list", { name: "Track catalog" })
    expect(within(catalog).getAllByRole("button")).toHaveLength(12)
    expect(screen.getAllByText(MUSIC_CREDIT).length).toBeGreaterThan(0)

    const footer = player()
    expect(within(footer).getByText(first.title)).toBeInTheDocument()
    expect(within(footer).getByText("Paused")).toBeInTheDocument()
    const queueButton = within(footer).getByRole("button", { name: "Queue" })
    expect(queueButton).toHaveAttribute("aria-expanded", "false")
    expect(queueButton).toHaveAttribute("aria-controls", "music-queue-sidebar")
    expect(
      screen.queryByRole("navigation", { name: "Music sections" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("region", { name: "Now Playing" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("complementary", { name: "Queue" })
    ).not.toBeInTheDocument()

    await user.click(queueButton)
    expect(queueButton).toHaveAttribute("aria-expanded", "true")
  })

  it("filters the catalog, clears searches, and plays or toggles tracks", async () => {
    const user = userEvent.setup()
    render(<MusicApp />)

    const search = screen.getByRole("searchbox", { name: "Search tracks" })
    await user.type(search, "temple")
    let catalog = screen.getByRole("list", { name: "Track catalog" })
    expect(within(catalog).getAllByRole("button")).toHaveLength(1)
    expect(within(catalog).getByText("Temple at Dawn")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(search).toHaveValue("")
    catalog = screen.getByRole("list", { name: "Track catalog" })
    expect(within(catalog).getAllByRole("button")).toHaveLength(12)

    await user.type(search, "zzzz")
    expect(screen.getByText("No tracks found")).toBeInTheDocument()
    const clearButtons = screen.getAllByRole("button", { name: "Clear search" })
    expect(clearButtons).toHaveLength(2)
    await user.click(clearButtons[1] as HTMLElement)
    catalog = screen.getByRole("list", { name: "Track catalog" })
    expect(within(catalog).getAllByRole("button")).toHaveLength(12)

    // Selecting the current track toggles playback.
    catalog = screen.getByRole("list", { name: "Track catalog" })
    await user.click(
      within(catalog).getByRole("button", { name: new RegExp(first.title) })
    )
    await waitFor(() =>
      expect(useMusicPlaybackStore.getState().status).toBe("playing")
    )
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    expect(within(player()).getByText("Playing")).toBeInTheDocument()

    // Selecting another track starts it immediately.
    await user.click(
      within(catalog).getByRole("button", { name: new RegExp(second.title) })
    )
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(second.src, 0)
    await waitFor(() =>
      expect(useMusicPlaybackStore.getState().status).toBe("playing")
    )
  })

  it("auto-scrolls the catalog and queue to the active track when it changes", async () => {
    const user = userEvent.setup()
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView")
    const third = TRACKS[2]
    useMusicStore.setState({
      queue: [second.id, third.id],
      currentId: second.id,
    })

    try {
      render(<MusicApp />)
      const catalog = screen.getByRole("list", { name: "Track catalog" })
      await waitFor(() =>
        expect(scrollIntoView.mock.contexts.at(-1)).toBe(
          within(catalog).getByRole("button", {
            name: new RegExp(second.title),
          })
        )
      )
      expect(scrollIntoView).toHaveBeenLastCalledWith({
        block: "nearest",
        behavior: "smooth",
      })

      scrollIntoView.mockClear()
      await user.click(
        within(catalog).getByRole("button", { name: new RegExp(third.title) })
      )
      await waitFor(() =>
        expect(scrollIntoView.mock.contexts.at(-1)).toBe(
          within(catalog).getByRole("button", {
            name: new RegExp(third.title),
          })
        )
      )

      scrollIntoView.mockClear()
      await user.click(within(player()).getByRole("button", { name: "Queue" }))
      const queueList = screen.getByRole("list", { name: "Tracks in queue" })
      await waitFor(() =>
        expect(scrollIntoView.mock.contexts.at(-1)).toBe(
          within(queueList).getByRole("button", {
            name: new RegExp(third.title),
          })
        )
      )
    } finally {
      scrollIntoView.mockRestore()
    }
  })

  it("toggles and closes the queue sidebar from the footer player", async () => {
    const user = userEvent.setup()
    render(<MusicApp />)
    const queueButton = within(player()).getByRole("button", { name: "Queue" })

    await user.click(queueButton)
    const aside = screen.getByRole("complementary", { name: "Queue" })
    expect(aside).toHaveAttribute("id", "music-queue-sidebar")
    expect(
      within(aside).getByRole("region", { name: "Playback queue" })
    ).toBeInTheDocument()
    expect(queueButton).toHaveAttribute("aria-expanded", "true")

    // Clicking the footer toggle again hides the sidebar.
    await user.click(queueButton)
    expect(
      screen.queryByRole("complementary", { name: "Queue" })
    ).not.toBeInTheDocument()
    expect(queueButton).toHaveAttribute("aria-expanded", "false")

    // The sidebar's own close button hides it too.
    await user.click(queueButton)
    const reopened = screen.getByRole("complementary", { name: "Queue" })
    await user.click(
      within(reopened).getByRole("button", { name: "Close queue" })
    )
    expect(
      screen.queryByRole("complementary", { name: "Queue" })
    ).not.toBeInTheDocument()
    expect(queueButton).toHaveAttribute("aria-expanded", "false")
  })

  it("shows queue rows, handles empty queues, and selects tracks", async () => {
    const user = userEvent.setup()
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
    })
    render(<MusicApp />)
    await user.click(within(player()).getByRole("button", { name: "Queue" }))
    expect(TRACK_IDS).toHaveLength(12)

    const list = screen.getByRole("list", { name: "Tracks in queue" })
    expect(within(list).getAllByRole("button")).toHaveLength(2)

    await user.click(
      within(list).getByRole("button", { name: new RegExp(second.title) })
    )
    expect(useMusicStore.getState().currentId).toBe(second.id)

    await waitFor(() =>
      expect(useMusicPlaybackStore.getState().status).toBe("playing")
    )
    await user.click(
      within(screen.getByRole("list", { name: "Tracks in queue" })).getByRole(
        "button",
        { name: new RegExp(second.title) }
      )
    )
    await waitFor(() =>
      expect(useMusicPlaybackStore.getState().status).toBe("paused")
    )

    act(() => {
      useMusicStore.setState({ queue: [] })
    })
    expect(screen.getByText("Queue is empty")).toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ queue: ["missing-track"] })
    })
    expect(
      within(
        screen.getByRole("list", { name: "Tracks in queue" })
      ).queryAllByRole("button")
    ).toHaveLength(0)
    expect(screen.queryByText("Queue is empty")).not.toBeInTheDocument()
  })

  it("opens the queue as a right-side sheet on compact windows", async () => {
    const user = userEvent.setup()
    render(<MusicApp />)

    resize(500)
    expect(
      screen.queryByRole("complementary", { name: "Queue" })
    ).not.toBeInTheDocument()
    const getQueueButton = () =>
      within(player()).getByRole("button", { name: "Queue" })
    expect(getQueueButton()).toHaveAttribute("aria-expanded", "false")

    // Repeating the same width is a no-op; a zero-width fallback is wide.
    resize(500)
    resize(null)

    resize(500)
    const queueButton = getQueueButton()
    await user.click(queueButton)
    const dialog = await screen.findByRole("dialog")
    expect(dialog).toHaveAttribute("id", "music-queue-sidebar")
    expect(
      within(dialog).getByRole("region", { name: "Playback queue" })
    ).toBeInTheDocument()
    expect(queueButton).toHaveAttribute("aria-expanded", "true")

    await user.click(
      within(dialog).getByRole("button", { name: "Close queue" })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )

    // Escape dismisses the sheet through the controlled open change.
    await user.click(getQueueButton())
    await screen.findByRole("dialog")
    await user.keyboard("{Escape}")
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )

    // Moving to a wide window closes the transient sheet state.
    await user.click(getQueueButton())
    await screen.findByRole("dialog")
    resize(900)
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(
      screen.queryByRole("complementary", { name: "Queue" })
    ).not.toBeInTheDocument()
    expect(getQueueButton()).toHaveAttribute("aria-expanded", "false")

    // Fallback when an observer entry has no width uses the layout rect.
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 300 } as DOMRect)
    resize(null)
    rect.mockRestore()
    await user.click(getQueueButton())
    await screen.findByRole("dialog")
  })

  it("renders player volume icons, errors, and missing track metadata", async () => {
    const user = userEvent.setup()
    const { unmount } = render(<MusicApp />)
    const footer = player()

    expect(footer.querySelector(".lucide-volume-2")).not.toBeNull()
    act(() => {
      useMusicStore.setState({ playerVolume: 30 })
    })
    expect(footer.querySelector(".lucide-volume-1")).not.toBeNull()
    act(() => {
      useMusicStore.setState({ playerVolume: 0 })
    })
    expect(footer.querySelector(".lucide-volume-x")).not.toBeNull()

    expect(footer.querySelectorAll('input[type="range"]')).toHaveLength(1)
    await user.click(
      within(footer).getByRole("button", { name: "Player volume" })
    )
    const popover = await screen.findByRole("dialog")
    expect(within(popover).getByText("0%")).toBeInTheDocument()
    const slider = popover.querySelector('input[type="range"]')
    expect(slider).not.toBeNull()
    fireEvent.change(slider as HTMLInputElement, {
      target: { value: "64" },
    })
    expect(useMusicStore.getState().playerVolume).toBe(64)
    expect(within(popover).getByText("64%")).toBeInTheDocument()
    await user.click(
      within(footer).getByRole("button", { name: "Player volume" })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )

    act(() => {
      useMusicPlaybackStore.setState({
        status: "error",
        error: "Could not play this track.",
      })
    })
    expect(within(footer).getByText("Error")).toBeInTheDocument()
    expect(within(footer).getByRole("alert")).toHaveTextContent(
      "Could not play this track."
    )

    act(() => {
      useMusicPlaybackStore.setState({ status: "loading", error: null })
    })
    expect(within(footer).getByText("Loading")).toBeInTheDocument()
    expect(within(footer).queryByRole("alert")).not.toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ currentId: "missing" })
    })
    expect(within(footer).getByText("No track selected")).toBeInTheDocument()
    expect(within(footer).getByText(MUSIC_CREDIT)).toBeInTheDocument()
    expect(within(footer).queryByText(first.title)).not.toBeInTheDocument()
    expect(footer.querySelector('[data-slot="music-artwork"]')).toBeNull()

    unmount()
  })

  it("pauses through footer transport and keeps the player mounted", async () => {
    const user = userEvent.setup()
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    render(<MusicApp />)

    await user.click(within(player()).getByRole("button", { name: "Pause" }))
    expect(engineMock.pause).toHaveBeenCalled()

    act(() => {
      useMusicStore.setState({ currentId: "missing" })
    })
    expect(player()).toBeInTheDocument()
  })
})
