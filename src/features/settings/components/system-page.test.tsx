// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SystemPage } from "@/features/settings/components/system-page"
import { getDeviceName, USER } from "@/lib/session/profile"
import { OPFS_UNAVAILABLE_MESSAGE } from "@/lib/wallpapers/validation"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"
import { useWallpapersStore } from "@/store/wallpapers"

const opfsMock = vi.hoisted(() => ({
  isOpfsSupported: vi.fn<() => boolean>(),
  waitForPendingWallpaperOperations: vi.fn<() => Promise<void>>(),
  suspendWallpaperOperations: vi.fn<() => void>(),
  resumeWallpaperOperations: vi.fn<() => void>(),
}))

vi.mock("@/lib/wallpapers/opfs", () => opfsMock)

const siteDataMock = vi.hoisted(() => ({
  clearSiteData: vi.fn<() => Promise<void>>(),
  reloadPage: vi.fn<() => void>(),
}))

vi.mock("@/lib/system/site-data", () => siteDataMock)

vi.mock("@/hooks/use-fingerprint-support", () => ({
  useFingerprintSupport: () => "unsupported",
}))

const first: UserWallpaper = {
  id: "wp-1",
  name: "first.png",
  mime: "image/png",
  filename: "file-1",
  size: 1024,
  createdAt: 1,
}

const second: UserWallpaper = {
  id: "wp-2",
  name: "second.webp",
  mime: "image/webp",
  filename: "file-2",
  size: 512,
  createdAt: 2,
}

describe("SystemPage", () => {
  beforeEach(() => {
    opfsMock.isOpfsSupported.mockReset().mockReturnValue(true)
    opfsMock.waitForPendingWallpaperOperations
      .mockReset()
      .mockResolvedValue(undefined)
    opfsMock.suspendWallpaperOperations.mockReset()
    opfsMock.resumeWallpaperOperations.mockReset()
    siteDataMock.clearSiteData.mockReset().mockResolvedValue(undefined)
    siteDataMock.reloadPage.mockReset()
  })

  it("shows device details, storage summary, and navigates to wallpapers", async () => {
    const user = userEvent.setup()
    const onManageWallpapers = vi.fn()
    useWallpapersStore.setState({ wallpapers: [first, second] })
    render(<SystemPage onManageWallpapers={onManageWallpapers} />)

    expect(screen.getByRole("heading", { name: "System" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Device" })).toBeInTheDocument()
    expect(screen.getByText(USER.name)).toBeInTheDocument()
    expect(screen.getByText(USER.role)).toBeInTheDocument()
    expect(screen.getByText(getDeviceName())).toBeInTheDocument()
    expect(
      screen.getByText(
        /personal portfolio project, presented as a simulated operating system/
      )
    ).toBeInTheDocument()

    expect(screen.getByText("2 uploaded wallpapers")).toBeInTheDocument()
    expect(
      screen.getByText("1.5 KB stored in browser OPFS.")
    ).toBeInTheDocument()
    expect(screen.getByText("OPFS available")).toBeInTheDocument()
    expect(screen.queryByText(OPFS_UNAVAILABLE_MESSAGE)).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Manage wallpapers" }))
    expect(onManageWallpapers).toHaveBeenCalledTimes(1)
  })

  it("uses singular copy for one wallpaper and reports OPFS unavailability", () => {
    opfsMock.isOpfsSupported.mockReturnValue(false)
    useWallpapersStore.setState({ wallpapers: [first] })
    render(<SystemPage onManageWallpapers={() => undefined} />)

    expect(screen.getByText("1 uploaded wallpaper")).toBeInTheDocument()
    expect(
      screen.getByText("Browser OPFS is unavailable; uploads are disabled.")
    ).toBeInTheDocument()
    expect(screen.getByText("OPFS unavailable")).toBeInTheDocument()
    expect(screen.getByText(OPFS_UNAVAILABLE_MESSAGE)).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Storage" })).toBeInTheDocument()
  })

  it("renders OSD visibility switches with defaults, disables rows, and preserves values", async () => {
    const user = userEvent.setup()
    render(<SystemPage onManageWallpapers={() => undefined} />)

    expect(
      screen.getByRole("heading", { name: "On-screen display" })
    ).toBeInTheDocument()
    const master = screen.getByRole("switch", {
      name: "Show on-screen display",
    })
    expect(master).toHaveAttribute("aria-checked", "true")

    const volume = screen.getByRole("switch", { name: "System volume" })
    const brightness = screen.getByRole("switch", { name: "Brightness" })
    const media = screen.getByRole("switch", { name: "Now Playing" })
    const wifi = screen.getByRole("switch", { name: "Wi-Fi" })
    const darkMode = screen.getByRole("switch", { name: "Dark mode" })
    expect(volume).toHaveAttribute("aria-checked", "true")
    expect(brightness).toHaveAttribute("aria-checked", "true")
    expect(media).toHaveAttribute("aria-checked", "true")
    expect(wifi).toHaveAttribute("aria-checked", "true")
    expect(darkMode).toHaveAttribute("aria-checked", "true")

    const soundGroup = screen.getByRole("button", { name: "Sound & display" })
    await user.click(soundGroup)
    expect(
      screen.queryByRole("switch", { name: "System volume" })
    ).not.toBeInTheDocument()
    await user.click(soundGroup)
    expect(
      screen.getByRole("switch", { name: "System volume" })
    ).toBeInTheDocument()

    await user.click(wifi)
    expect(wifi).toHaveAttribute("aria-checked", "false")
    expect(useSettingsStore.getState().osdEvents.wifi).toBe(false)

    await user.click(master)
    expect(master).toHaveAttribute("aria-checked", "false")
    expect(wifi).toHaveAttribute("aria-disabled", "true")
    expect(wifi).toHaveAttribute("aria-checked", "false")
    await user.click(wifi)
    expect(useSettingsStore.getState().osdEnabled).toBe(false)
    expect(useSettingsStore.getState().osdEvents.wifi).toBe(false)

    await user.click(master)
    expect(wifi).not.toHaveAttribute("aria-disabled", "true")
    expect(wifi).toHaveAttribute("aria-checked", "false")
  })

  it("shows the Music player volume OSD row only while Music is active", async () => {
    const user = userEvent.setup()
    render(<SystemPage onManageWallpapers={() => undefined} />)

    expect(
      screen.queryByRole("switch", { name: "Music player volume" })
    ).not.toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ active: true })
    })
    const musicVolume = screen.getByRole("switch", {
      name: "Music player volume",
    })
    expect(musicVolume).toHaveAttribute("aria-checked", "true")

    await user.click(musicVolume)
    expect(musicVolume).toHaveAttribute("aria-checked", "false")
    expect(useSettingsStore.getState().osdEvents.musicVolume).toBe(false)

    act(() => {
      useMusicStore.setState({ active: false })
    })
    expect(
      screen.queryByRole("switch", { name: "Music player volume" })
    ).not.toBeInTheDocument()
    expect(useSettingsStore.getState().osdEvents.musicVolume).toBe(false)
  })

  it("opens the reset confirmation dialog and closes it from Cancel", async () => {
    const user = userEvent.setup()
    render(<SystemPage onManageWallpapers={() => undefined} />)

    expect(screen.getByRole("heading", { name: "Reset" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Reset all data" }))

    expect(await screen.findByText("Reset all data?")).toBeInTheDocument()
    expect(
      screen.getByText(/permanently erases all data stored by this site/)
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await waitFor(() =>
      expect(screen.queryByText("Reset all data?")).not.toBeInTheDocument()
    )
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
    expect(siteDataMock.reloadPage).not.toHaveBeenCalled()
  })
})
