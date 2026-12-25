// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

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
vi.mock("@/features/library/components/library-app", () => ({
  LibraryApp: ({ windowId }: { windowId: string }) => (
    <p>{`library:${windowId}`}</p>
  ),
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

import type { AppId } from "@/lib/window/apps"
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

  it("renders nothing for apps without content", () => {
    const { container } = render(renderAppContent(makeWindow("finder"), false))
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
})
