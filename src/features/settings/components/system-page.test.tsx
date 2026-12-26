// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SystemPage } from "@/features/settings/components/system-page"
import { getDeviceName, USER } from "@/lib/session/profile"
import { OPFS_UNAVAILABLE_MESSAGE } from "@/lib/wallpapers/validation"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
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
    expect(
      screen.getByRole("heading", { name: "Device & About" })
    ).toBeInTheDocument()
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
