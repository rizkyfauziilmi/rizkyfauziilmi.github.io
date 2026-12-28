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

import { ThemeProvider } from "@/components/theme-provider"
import { SidebarProvider } from "@/components/ui/sidebar"
import { SettingsApp } from "@/features/settings/components/settings-app"
import {
  SettingsRail,
  type SettingsTabId,
} from "@/features/settings/components/settings-rail"
import type { SolarCoordinates } from "@/lib/system/solar"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useClockStore } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"
import { useWallpapersStore } from "@/store/wallpapers"

const opfsMock = vi.hoisted(() => ({
  isOpfsSupported: vi.fn<() => boolean>(),
  writeWallpaperFile: vi.fn<(filename: string, blob: Blob) => Promise<void>>(),
  deleteWallpaperFile: vi.fn<(filename: string) => Promise<void>>(),
  readWallpaperFile: vi.fn<(filename: string) => Promise<Blob>>(),
  waitForPendingWallpaperOperations: vi.fn<() => Promise<void>>(),
  suspendWallpaperOperations: vi.fn<() => void>(),
  resumeWallpaperOperations: vi.fn<() => void>(),
}))

const githubMock = vi.hoisted(() => ({ fetchGithubReleases: vi.fn() }))
const geoMock = vi.hoisted(() => ({
  requestCurrentLocation: vi.fn<() => Promise<SolarCoordinates>>(),
}))

vi.mock("@/lib/wallpapers/opfs", () => opfsMock)
vi.mock("@/lib/system/geolocation", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/system/geolocation")>()
  return {
    ...actual,
    requestCurrentLocation: geoMock.requestCurrentLocation,
  }
})
vi.mock("@/lib/github/releases", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github/releases")>()
  return { ...actual, fetchGithubReleases: githubMock.fetchGithubReleases }
})

const existing: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-file",
  size: 4,
  createdAt: 1,
}

const second: UserWallpaper = {
  id: "wp-2",
  name: "second.png",
  mime: "image/png",
  filename: "wp-file-2",
  size: 4,
  createdAt: 2,
}

function renderSettings() {
  return render(
    <ThemeProvider disableTransitionOnChange={false}>
      <SettingsApp />
    </ThemeProvider>
  )
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

describe("SettingsApp", () => {
  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>

  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ""
    opfsMock.isOpfsSupported.mockReset().mockReturnValue(true)
    opfsMock.writeWallpaperFile.mockReset().mockResolvedValue(undefined)
    opfsMock.deleteWallpaperFile.mockReset().mockResolvedValue(undefined)
    opfsMock.readWallpaperFile
      .mockReset()
      .mockResolvedValue(
        new File(["data"], "wallpaper.png", { type: "image/png" })
      )
    opfsMock.waitForPendingWallpaperOperations
      .mockReset()
      .mockResolvedValue(undefined)
    opfsMock.suspendWallpaperOperations.mockReset()
    opfsMock.resumeWallpaperOperations.mockReset()
    githubMock.fetchGithubReleases.mockReset().mockResolvedValue([])
    geoMock.requestCurrentLocation.mockReset()
    createObjectURL = vi.fn(() => "blob:wallpaper")
    revokeObjectURL = vi.fn()
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    })
  })

  it("switches between all nine Settings tabs", async () => {
    const user = userEvent.setup()
    renderSettings()

    const rail = screen.getByLabelText("Settings sections")
    const nav = within(rail).getByRole("navigation", { name: "Settings" })
    const tabs = within(nav).getAllByRole("button")
    expect(tabs).toHaveLength(9)
    expect(tabs[0]).toHaveAccessibleName("Appearance")
    expect(tabs[1]).toHaveAccessibleName("Dock")
    expect(tabs[2]).toHaveAccessibleName("Display & Sound")
    expect(tabs[3]).toHaveAccessibleName("Date & Time")
    expect(tabs[4]).toHaveAccessibleName("Calendar")
    expect(tabs[5]).toHaveAccessibleName("Network")
    expect(tabs[6]).toHaveAccessibleName("Power & Session")
    expect(tabs[7]).toHaveAccessibleName("System")
    expect(tabs[8]).toHaveAccessibleName("About")
    expect(tabs[0]).toHaveAttribute("aria-current", "page")

    await user.click(tabs[1])
    expect(tabs[1]).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { name: "Dock" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Auto-hide" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Magnification" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Icon size" })
    ).toBeInTheDocument()

    await user.click(tabs[2])
    expect(tabs[2]).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("heading", { name: "Display & Sound" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Brightness" })
    ).toBeInTheDocument()

    await user.click(tabs[3])
    expect(tabs[3]).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("heading", { name: "Date & Time" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Time format" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Date & time" })
    ).toBeInTheDocument()

    await user.click(tabs[4])
    expect(tabs[4]).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("heading", { name: "Calendar" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Start of week" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "New event defaults" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Imported calendars" })
    ).toBeInTheDocument()

    await user.click(tabs[5])
    expect(tabs[5]).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { name: "Network" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Wi-Fi" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Bluetooth" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Airplane Mode" })
    ).toBeInTheDocument()

    await user.click(tabs[6])
    expect(tabs[6]).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("heading", { name: "Power & Session" })
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Battery" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Caffeine" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Auto-lock" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Unlock & security" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Account & session" })
    ).toBeInTheDocument()

    await user.click(tabs[7])
    expect(tabs[7]).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { name: "System" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Device" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Storage" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Reset" })).toBeInTheDocument()

    await user.click(tabs[8])
    expect(tabs[8]).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { name: "About" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Kyra OS" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Release notes" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Licenses & credits" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Project license/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Runtime libraries/ })
    ).toBeInTheDocument()

    await user.click(tabs[7])
    await user.click(screen.getByRole("button", { name: "Manage wallpapers" }))
    expect(tabs[0]).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("heading", { name: "Appearance" })
    ).toBeInTheDocument()
  }, 15_000)

  it("collapses the sidebar to icons and expands it again", async () => {
    const user = userEvent.setup()
    renderSettings()

    const collapse = screen.getByRole("button", { name: "Collapse sidebar" })
    const container = collapse.closest('[data-slot="sidebar-container"]')
    const root = container?.parentElement
    expect(root).toHaveAttribute("data-state", "expanded")

    await user.click(collapse)
    expect(root).toHaveAttribute("data-state", "collapsed")
    expect(root).toHaveAttribute("data-collapsible", "icon")

    const displaySound = screen.getByRole("button", {
      name: "Display & Sound",
    })
    await user.click(displaySound)
    expect(
      screen.getByRole("heading", { name: "Display & Sound" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Expand sidebar" }))
    expect(root).toHaveAttribute("data-state", "expanded")
    expect(root).toHaveAttribute("data-collapsible", "")
  })

  it("switches between light and dark previews", async () => {
    const user = userEvent.setup()
    renderSettings()

    expect(
      screen.getByRole("heading", { name: "Appearance" })
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Theme" })).toBeInTheDocument()

    const light = screen.getByRole("button", { name: "Light" })
    const dark = screen.getByRole("button", { name: "Dark" })
    expect(light).toHaveAttribute("aria-pressed", "true")
    expect(dark).toHaveAttribute("aria-pressed", "false")

    await user.click(dark)
    expect(light).toHaveAttribute("aria-pressed", "false")
    expect(dark).toHaveAttribute("aria-pressed", "true")
    expect(document.documentElement).toHaveClass("dark")
    expect(window.localStorage.getItem("theme")).toBe("dark")
  })

  it("enables the automatic solar theme after ensuring the shared location", async () => {
    const user = userEvent.setup()
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    useClockStore.getState().setManualTime(day)
    geoMock.requestCurrentLocation.mockResolvedValueOnce({
      latitude: 0,
      longitude,
    })
    renderSettings()

    const autoTheme = screen.getByRole("switch", {
      name: "Automatic theme",
    })
    expect(autoTheme).toHaveAttribute("aria-checked", "false")

    await user.click(autoTheme)

    await waitFor(() =>
      expect(window.localStorage.getItem("theme")).toBe("sunrise-to-sunset")
    )
    expect(geoMock.requestCurrentLocation).toHaveBeenCalledTimes(1)
    expect(useSettingsStore.getState().solarLocation).toEqual({
      latitude: 0,
      longitude,
    })
    expect(autoTheme).toHaveAttribute("aria-checked", "true")
    expect(document.documentElement).toHaveClass("light")
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    expect(screen.getByText(/^Sunset .* · Sunrise /)).toBeInTheDocument()

    await user.click(autoTheme)
    expect(window.localStorage.getItem("theme")).toBe("light")
    expect(autoTheme).toHaveAttribute("aria-checked", "false")
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  it("keeps the previous theme when automatic theme geolocation fails", async () => {
    const user = userEvent.setup()
    geoMock.requestCurrentLocation.mockRejectedValueOnce(
      new Error("Permission denied")
    )
    window.localStorage.setItem("theme", "dark")
    renderSettings()

    const autoTheme = screen.getByRole("switch", {
      name: "Automatic theme",
    })
    await user.click(autoTheme)

    expect(await screen.findByText("Location unavailable")).toBeInTheDocument()
    expect(screen.getByText("Permission denied")).toBeInTheDocument()
    expect(window.localStorage.getItem("theme")).toBe("dark")
    expect(useSettingsStore.getState().solarLocation).toBeNull()
    expect(autoTheme).toHaveAttribute("aria-checked", "false")
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  it("keeps a manual theme chosen while automatic theme geolocation is pending", async () => {
    const user = userEvent.setup()
    const deferred = createDeferred<SolarCoordinates>()
    geoMock.requestCurrentLocation.mockReturnValueOnce(deferred.promise)
    renderSettings()

    await user.click(screen.getByRole("switch", { name: "Automatic theme" }))
    expect(screen.getByRole("status")).toHaveTextContent("Requesting location…")

    await user.click(screen.getByRole("button", { name: "Light" }))
    expect(window.localStorage.getItem("theme")).toBe("light")
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    await act(async () => {
      deferred.resolve({ latitude: 0, longitude: 0 })
      await deferred.promise
    })

    expect(window.localStorage.getItem("theme")).toBe("light")
    expect(useSettingsStore.getState().solarLocation).toBeNull()
    expect(
      screen.getByRole("switch", { name: "Automatic theme" })
    ).toHaveAttribute("aria-checked", "false")
  })

  it("lists system and built-in wallpapers and selects them", async () => {
    const user = userEvent.setup()
    renderSettings()

    expect(
      screen.getByRole("heading", { name: "Wallpaper" })
    ).toBeInTheDocument()
    const system = screen.getByRole("button", { name: "Default System" })
    const light = screen.getByRole("button", { name: "Default Light" })
    const dark = screen.getByRole("button", { name: "Default Dark" })
    expect(system).toHaveAttribute("aria-pressed", "true")
    expect(light).toHaveAttribute("aria-pressed", "false")
    expect(dark).toHaveAttribute("aria-pressed", "false")
    expect(
      screen.queryByRole("button", { name: /^Delete / })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Upload wallpaper" })
    ).toBeEnabled()

    await user.click(screen.getByRole("button", { name: "Upload wallpaper" }))
    await user.click(dark)
    expect(useWallpapersStore.getState().selectedId).toBe("default-dark")
    expect(dark).toHaveAttribute("aria-pressed", "true")
    expect(light).toHaveAttribute("aria-pressed", "false")

    await user.click(light)
    expect(useWallpapersStore.getState().selectedId).toBe("default-light")
    expect(light).toHaveAttribute("aria-pressed", "true")

    await user.click(system)
    expect(useWallpapersStore.getState().selectedId).toBe("default-system")
    expect(system).toHaveAttribute("aria-pressed", "true")
    expect(light).toHaveAttribute("aria-pressed", "false")
  })

  it("previews the active wallpaper in both theme cards unless the system option is selected", async () => {
    const user = userEvent.setup()
    renderSettings()

    const light = screen.getByRole("button", { name: "Light" })
    const dark = screen.getByRole("button", { name: "Dark" })
    const lightPreview = light.firstElementChild as HTMLElement
    const darkPreview = dark.firstElementChild as HTMLElement
    expect(lightPreview.style.backgroundImage).toContain("/orb-light.webp")
    expect(darkPreview.style.backgroundImage).toContain("/orb-dark.png")

    await user.click(screen.getByRole("button", { name: "Default Dark" }))
    expect(lightPreview.style.backgroundImage).toContain("/orb-dark.png")
    expect(darkPreview.style.backgroundImage).toContain("/orb-dark.png")

    await user.click(screen.getByRole("button", { name: "Default System" }))
    expect(lightPreview.style.backgroundImage).toContain("/orb-light.webp")
    expect(darkPreview.style.backgroundImage).toContain("/orb-dark.png")

    act(() => {
      useWallpapersStore.setState({
        selectedId: "wp-1",
        wallpapers: [existing],
      })
    })
    await waitFor(() =>
      expect(lightPreview.style.backgroundImage).toContain("blob:wallpaper")
    )
    expect(darkPreview.style.backgroundImage).toContain("blob:wallpaper")
  })

  it("uploads a wallpaper, stores it in OPFS, and lets the user select it", async () => {
    const user = userEvent.setup()
    renderSettings()

    const input = screen.getByLabelText("Choose wallpaper file")
    const file = new File(["image"], "holiday.png", { type: "image/png" })
    await user.upload(input, file)

    await waitFor(() =>
      expect(useWallpapersStore.getState().wallpapers).toHaveLength(1)
    )
    const added = useWallpapersStore.getState().wallpapers[0]!
    expect(useWallpapersStore.getState().selectedId).toBe(added.id)
    expect(opfsMock.writeWallpaperFile).toHaveBeenCalledWith(added.id, file)

    const card = await screen.findByRole("button", { name: "holiday.png" })
    await waitFor(() => expect(card).toBeEnabled())
    expect(card).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: "Delete holiday.png" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Default Dark" }))
    expect(card).toHaveAttribute("aria-pressed", "false")
    await user.click(card)
    expect(useWallpapersStore.getState().selectedId).toBe(added.id)
    expect(card).toHaveAttribute("aria-pressed", "true")
  })

  it("rejects invalid files with an error alert and clears it after a valid upload", async () => {
    const user = userEvent.setup({ applyAccept: false })
    renderSettings()

    const input = screen.getByLabelText("Choose wallpaper file")
    fireEvent.change(input, { target: { files: [] } })
    expect(opfsMock.writeWallpaperFile).not.toHaveBeenCalled()

    await user.upload(
      input,
      new File(["x"], "notes.txt", { type: "text/plain" })
    )
    expect(
      await screen.findByText("Choose a PNG, JPEG, or WebP image.")
    ).toBeInTheDocument()
    expect(screen.getByText("Wallpaper update failed")).toBeInTheDocument()
    expect(opfsMock.writeWallpaperFile).not.toHaveBeenCalled()
    expect(useWallpapersStore.getState().wallpapers).toEqual([])

    await user.upload(
      input,
      new File(["image"], "holiday.webp", { type: "image/webp" })
    )
    await waitFor(() =>
      expect(useWallpapersStore.getState().wallpapers).toHaveLength(1)
    )
    expect(
      screen.queryByText("Choose a PNG, JPEG, or WebP image.")
    ).not.toBeInTheDocument()
  })

  it("shows an error when saving a wallpaper fails", async () => {
    const user = userEvent.setup()
    opfsMock.writeWallpaperFile.mockRejectedValue(new Error("quota"))
    renderSettings()

    await user.upload(
      screen.getByLabelText("Choose wallpaper file"),
      new File(["image"], "holiday.png", { type: "image/png" })
    )

    expect(
      await screen.findByText("Could not save the wallpaper to storage.")
    ).toBeInTheDocument()
    expect(useWallpapersStore.getState().wallpapers).toEqual([])
  })

  it("explains when OPFS storage is unavailable and disables uploads", () => {
    opfsMock.isOpfsSupported.mockReturnValue(false)
    renderSettings()

    expect(
      screen.getByText("Wallpaper storage unavailable")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Wallpaper storage is not supported in this browser.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Upload wallpaper" })
    ).toBeDisabled()
  })

  it("confirms deletion, keeps the wallpaper on cancel, and removes it on confirm", async () => {
    const user = userEvent.setup()
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
    renderSettings()

    const card = await screen.findByRole("button", { name: "banner.png" })
    await waitFor(() => expect(card).toBeEnabled())
    expect(card).toHaveAttribute("aria-pressed", "true")

    const deleteButton = screen.getByRole("button", {
      name: "Delete banner.png",
    })
    await user.click(deleteButton)
    expect(screen.getByText("Delete wallpaper?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await waitFor(() =>
      expect(screen.queryByText("Delete wallpaper?")).not.toBeInTheDocument()
    )
    expect(opfsMock.deleteWallpaperFile).not.toHaveBeenCalled()
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      wallpapers: [existing],
    })

    await user.click(deleteButton)
    await user.click(screen.getByRole("button", { name: "Delete" }))
    await waitFor(() =>
      expect(useWallpapersStore.getState().wallpapers).toEqual([])
    )
    expect(opfsMock.deleteWallpaperFile).toHaveBeenCalledWith("wp-file")
    expect(useWallpapersStore.getState().selectedId).toBe("default-system")
    expect(
      screen.queryByRole("button", { name: "banner.png" })
    ).not.toBeInTheDocument()
  })

  it("marks missing files unavailable and reports deletion failures", async () => {
    const user = userEvent.setup()
    useWallpapersStore.setState({
      selectedId: "default-light",
      wallpapers: [existing],
    })
    opfsMock.readWallpaperFile.mockRejectedValue(new Error("missing"))
    opfsMock.deleteWallpaperFile.mockRejectedValue(new Error("busy"))
    renderSettings()

    const card = await screen.findByRole("button", { name: "banner.png" })
    await waitFor(() => expect(card).toBeDisabled())
    expect(card).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByText("Unavailable")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Delete banner.png" }))
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(
      await screen.findByText("Could not delete the wallpaper from storage.")
    ).toBeInTheDocument()
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "default-light",
      wallpapers: [existing],
    })
    expect(
      screen.getByRole("button", { name: "Delete banner.png" })
    ).toBeEnabled()
  })

  it("places fit and slideshow controls before the wallpaper cards", () => {
    renderSettings()

    const fit = screen.getByRole("heading", { name: "Fit" })
    const slideshow = screen.getByRole("heading", { name: "Slideshow" })
    const systemCard = screen.getByRole("button", { name: "Default System" })

    expect(
      fit.compareDocumentPosition(systemCard) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      slideshow.compareDocumentPosition(systemCard) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()

    const fitCard = fit.closest('[aria-labelledby="wallpaper-fit-heading"]')
    const slideshowCard = slideshow.closest(
      '[aria-labelledby="slideshow-heading"]'
    )
    expect(fitCard?.parentElement).toBe(slideshowCard?.parentElement)
    expect(fitCard?.parentElement).toHaveClass("grid")
    expect(fitCard?.parentElement).not.toHaveClass("items-start")
  })

  it("switches wallpaper fit modes from the fit picker", async () => {
    const user = userEvent.setup()
    renderSettings()

    expect(screen.getByRole("heading", { name: "Fit" })).toBeInTheDocument()
    const cover = screen.getByRole("button", { name: "Cover" })
    const stretch = screen.getByRole("button", { name: "Stretch" })
    expect(cover).toHaveAttribute("aria-pressed", "true")
    expect(stretch).toHaveAttribute("aria-pressed", "false")

    for (const name of ["Cover", "Contain", "Stretch", "Center", "Tile"]) {
      const button = screen.getByRole("button", { name })
      expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
    }

    await user.click(stretch)
    expect(useWallpapersStore.getState().fit).toBe("stretch")
    expect(stretch).toHaveAttribute("aria-pressed", "true")
    expect(cover).toHaveAttribute("aria-pressed", "false")

    const light = screen.getByRole("button", { name: "Light" })
    expect((light.firstElementChild as HTMLElement).style.backgroundSize).toBe(
      "100% 100%"
    )
  })

  it("disables slideshow controls until at least two user wallpapers exist", async () => {
    const user = userEvent.setup()
    renderSettings()

    const toggle = screen.getByRole("switch", {
      name: "Wallpaper slideshow",
    })
    expect(toggle).toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByText("Upload at least 2 wallpapers to enable slideshow.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "15s" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "30s" })).toBeDisabled()
    expect(screen.queryByRole("timer")).not.toBeInTheDocument()

    await act(async () => {
      useWallpapersStore.setState({
        selectedId: "wp-1",
        wallpapers: [existing],
      })
    })
    expect(toggle).toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByText("Upload at least 2 wallpapers to enable slideshow.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "1m" })).toBeDisabled()
    expect(screen.queryByRole("timer")).not.toBeInTheDocument()

    await act(async () => {
      useWallpapersStore.setState({
        selectedId: "wp-1",
        wallpapers: [existing, second],
      })
    })
    await waitFor(() =>
      expect(toggle).not.toHaveAttribute("aria-disabled", "true")
    )
    expect(
      screen.getByText("Rotate your uploaded wallpapers automatically.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "1m" })).toBeEnabled()

    await user.click(toggle)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: true,
      selectedId: "wp-1",
    })
    expect(useWallpapersStore.getState().nextSlideAt).toEqual(
      expect.any(Number)
    )
    expect(toggle).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("timer")).toHaveTextContent(
      /Next wallpaper in 0:(29|30)/
    )

    await user.click(screen.getByRole("button", { name: "1m" }))
    expect(useWallpapersStore.getState().slideshowIntervalMs).toBe(60_000)
    expect(screen.getByRole("button", { name: "1m" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    await user.click(toggle)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      nextSlideAt: null,
    })
    expect(screen.queryByRole("timer")).not.toBeInTheDocument()
  })
})

describe("SettingsRail", () => {
  it("renders inactive state for unknown tabs and reports tab selection", async () => {
    const user = userEvent.setup()
    const onSelectTab = vi.fn()
    render(
      <SidebarProvider>
        <SettingsRail
          activeTab={"other" as SettingsTabId}
          onSelectTab={onSelectTab}
        />
      </SidebarProvider>
    )

    const appearance = screen.getByRole("button", { name: "Appearance" })
    const displaySound = screen.getByRole("button", {
      name: "Display & Sound",
    })
    expect(appearance).not.toHaveAttribute("aria-current")
    expect(displaySound).not.toHaveAttribute("aria-current")
    await user.click(appearance)
    expect(onSelectTab).toHaveBeenCalledWith("appearance")
    await user.click(displaySound)
    expect(onSelectTab).toHaveBeenCalledWith("display-sound")
  })
})
