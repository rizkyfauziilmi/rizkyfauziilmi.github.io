// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

const mailMock = vi.hoisted(() => ({ shouldThrow: false }))

vi.mock("@/features/terminal/components/terminal-app", () => ({
  TerminalApp: ({
    windowId,
    focused,
  }: {
    windowId: string
    focused: boolean
  }) => <p>{`terminal:${windowId}:${String(focused)}`}</p>,
}))
vi.mock("@/features/browser/components/shell/browser-app", () => ({
  BrowserApp: ({ windowId }: { windowId: string }) => (
    <p>{`browser:${windowId}`}</p>
  ),
}))
vi.mock("@/features/code/components/code-app", () => ({
  CodeApp: ({ windowId, focused }: { windowId: string; focused: boolean }) => (
    <p>{`code:${windowId}:${String(focused)}`}</p>
  ),
}))
vi.mock("@/features/finder/components/finder-app", () => ({
  FinderApp: ({ windowId }: { windowId: string }) => (
    <p>{`finder:${windowId}`}</p>
  ),
}))
vi.mock("@/features/library/components/library-app", () => ({
  LibraryApp: ({ windowId }: { windowId: string }) => (
    <p>{`library:${windowId}`}</p>
  ),
}))
vi.mock("@/features/games/components/game-library-app", () => ({
  GameLibraryApp: () => <p>games-app</p>,
}))
vi.mock("@/features/mail/components/mail-app", () => ({
  MailApp: () => {
    if (mailMock.shouldThrow) throw new Error("mail exploded")
    return <p>mail-app</p>
  },
}))
vi.mock("@/features/music/components/music-app", () => ({
  MusicApp: () => <p>music-app</p>,
}))
vi.mock("@/features/settings/components/settings-app", () => ({
  SettingsApp: () => <p>settings-app</p>,
}))
vi.mock("@/features/viewer/components/viewer-app", () => ({
  ViewerApp: ({ windowId }: { windowId: string }) => (
    <p>{`viewer:${windowId}`}</p>
  ),
}))
vi.mock("@/features/browser/components/pages/browser-offline", () => ({
  BrowserOffline: ({ windowId }: { windowId: string }) => (
    <p>{`browser-offline:${windowId}`}</p>
  ),
}))
vi.mock("@/features/library/components/library-offline", () => ({
  LibraryOffline: ({ windowId }: { windowId: string }) => (
    <p>{`library-offline:${windowId}`}</p>
  ),
}))
vi.mock("@/features/music/components/music-offline", () => ({
  MusicOffline: ({ windowId }: { windowId: string }) => (
    <p>{`music-offline:${windowId}`}</p>
  ),
}))
vi.mock("@/features/games/components/games-offline", () => ({
  GamesOffline: ({ windowId }: { windowId: string }) => (
    <p>{`games-offline:${windowId}`}</p>
  ),
}))

import { getAppDefinition, type AppId } from "@/lib/window/apps"
import { renderAppContent } from "@/layouts/app-content"
import type { AppWindow } from "@/store/windows"

function makeWindow(appId: AppId): AppWindow {
  return {
    id: "window-1",
    appId,
    title: appId,
    x: 0,
    y: 0,
    width: 400,
    height: 300,
    restore: null,
    minimized: false,
    maximized: false,
    snapped: null,
    zIndex: 1,
  }
}

describe("renderAppContent", () => {
  afterEach(() => {
    mailMock.shouldThrow = false
  })

  it("shows a fallback then loads the terminal app", async () => {
    render(renderAppContent(makeWindow("terminal"), true))
    expect(screen.getByText(/Loading terminal\.\.\./)).toBeInTheDocument()
    expect(
      await screen.findByText("terminal:window-1:true")
    ).toBeInTheDocument()
  })

  it("loads the browser app", async () => {
    render(renderAppContent(makeWindow("browser"), false))
    expect(screen.getByText(/Loading browser\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("browser:window-1")).toBeInTheDocument()
  })

  it("loads the code app with focus state", async () => {
    render(renderAppContent(makeWindow("code"), false))
    expect(screen.getByText(/Loading code\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("code:window-1:false")).toBeInTheDocument()
  })

  it("loads the library app", async () => {
    render(renderAppContent(makeWindow("library"), false))
    expect(screen.getByText(/Loading library\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("library:window-1")).toBeInTheDocument()
  })

  it("loads the games app", async () => {
    render(renderAppContent(makeWindow("games"), false))
    expect(screen.getByText(/Loading games\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("games-app")).toBeInTheDocument()
  })

  it("loads the mail app", async () => {
    render(renderAppContent(makeWindow("mail"), false))
    expect(screen.getByText(/Loading mail\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("mail-app")).toBeInTheDocument()
  })

  it("loads the music app", async () => {
    render(renderAppContent(makeWindow("music"), false))
    expect(screen.getByText(/Loading music\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("music-app")).toBeInTheDocument()
  })

  it("loads the settings app", async () => {
    render(renderAppContent(makeWindow("settings"), false))
    expect(screen.getByText(/Loading settings\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("settings-app")).toBeInTheDocument()
  })

  it("loads the viewer app", async () => {
    render(renderAppContent(makeWindow("viewer"), false))
    expect(screen.getByText(/Loading viewer\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("viewer:window-1")).toBeInTheDocument()
  })

  it("loads the finder app", async () => {
    render(renderAppContent(makeWindow("finder"), false))
    expect(screen.getByText(/Loading finder\.\.\./)).toBeInTheDocument()
    expect(await screen.findByText("finder:window-1")).toBeInTheDocument()
  })

  it("renders nothing for apps without content", () => {
    const { container } = render(
      renderAppContent(
        { ...makeWindow("finder"), appId: "unknown" as AppId },
        false
      )
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("isolates a crashing app and recovers on retry", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    mailMock.shouldThrow = true

    render(renderAppContent(makeWindow("mail"), false))

    expect(await screen.findByText("mail crashed")).toBeInTheDocument()
    expect(screen.getByText("mail exploded")).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()

    mailMock.shouldThrow = false
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(await screen.findByText("mail-app")).toBeInTheDocument()

    consoleError.mockRestore()
  })

  it("closes the crashed window from the fallback", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    const win = makeWindow("mail")
    useWindowStore.setState({ windows: { [win.id]: win } })
    mailMock.shouldThrow = true

    render(renderAppContent(win, false))

    expect(await screen.findByText("mail crashed")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Close window" }))
    expect(useWindowStore.getState().windows).toEqual({})

    consoleError.mockRestore()
  })

  it("renders each gated app's own offline view while Wi-Fi is disconnected", async () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })

    const library = render(renderAppContent(makeWindow("library"), false))
    expect(
      await screen.findByText("library-offline:window-1")
    ).toBeInTheDocument()
    expect(screen.queryByText("library:window-1")).not.toBeInTheDocument()
    expect(screen.queryByText(/Loading library/)).not.toBeInTheDocument()
    library.unmount()

    const music = render(renderAppContent(makeWindow("music"), false))
    expect(
      await screen.findByText("music-offline:window-1")
    ).toBeInTheDocument()
    expect(screen.queryByText("music-app")).not.toBeInTheDocument()
    music.unmount()

    const games = render(renderAppContent(makeWindow("games"), false))
    expect(
      await screen.findByText("games-offline:window-1")
    ).toBeInTheDocument()
    expect(screen.queryByText("games-app")).not.toBeInTheDocument()
    games.unmount()

    render(renderAppContent(makeWindow("browser"), false))
    expect(
      await screen.findByText("browser-offline:window-1")
    ).toBeInTheDocument()
    expect(screen.queryByText("browser:window-1")).not.toBeInTheDocument()
  })

  it("keeps non-Wi-Fi apps available offline and restores gated content on reconnect", async () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const mail = render(renderAppContent(makeWindow("mail"), false))
    expect(await screen.findByText("mail-app")).toBeInTheDocument()
    mail.unmount()

    render(renderAppContent(makeWindow("library"), false))
    expect(
      await screen.findByText("library-offline:window-1")
    ).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(await screen.findByText("library:window-1")).toBeInTheDocument()
    expect(
      screen.queryByText("library-offline:window-1")
    ).not.toBeInTheDocument()
  })

  it("falls back to a generic offline notice when a needWifi app has no view", async () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const mail = getAppDefinition("mail")!
    mail.needWifi = true
    try {
      render(renderAppContent(makeWindow("mail"), false))
      expect(await screen.findByText("Wi-Fi required")).toBeInTheDocument()
      expect(
        screen.getByText(/Mail needs a Wi-Fi connection to open/)
      ).toBeInTheDocument()
      expect(screen.queryByText("mail-app")).not.toBeInTheDocument()
    } finally {
      mail.needWifi = false
    }
  })
})
