// @vitest-environment jsdom
import {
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
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useWallpapersStore } from "@/store/wallpapers"

const opfsMock = vi.hoisted(() => ({
  isOpfsSupported: vi.fn<() => boolean>(),
  writeWallpaperFile: vi.fn<(filename: string, blob: Blob) => Promise<void>>(),
  deleteWallpaperFile: vi.fn<(filename: string) => Promise<void>>(),
  readWallpaperFile: vi.fn<(filename: string) => Promise<Blob>>(),
}))

vi.mock("@/lib/wallpapers/opfs", () => opfsMock)

const existing: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-file",
  size: 4,
  createdAt: 1,
}

function renderSettings() {
  return render(
    <ThemeProvider disableTransitionOnChange={false}>
      <SettingsApp />
    </ThemeProvider>
  )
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

  it("shows only the Appearance tab and switches between light and dark previews", async () => {
    const user = userEvent.setup()
    renderSettings()

    const rail = screen.getByLabelText("Settings sections")
    const nav = within(rail).getByRole("navigation", { name: "Settings" })
    const tabs = within(nav).getAllByRole("button")
    expect(tabs).toHaveLength(1)
    expect(tabs[0]).toHaveAccessibleName("Appearance")
    expect(tabs[0]).toHaveAttribute("aria-current", "page")

    await user.click(tabs[0])
    expect(tabs[0]).toHaveAttribute("aria-current", "page")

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

  it("lists both built-in wallpapers and selects them", async () => {
    const user = userEvent.setup()
    renderSettings()

    expect(
      screen.getByRole("heading", { name: "Wallpaper" })
    ).toBeInTheDocument()
    const light = screen.getByRole("button", { name: "Default Light" })
    const dark = screen.getByRole("button", { name: "Default Dark" })
    expect(light).toHaveAttribute("aria-pressed", "true")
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
    expect(useWallpapersStore.getState().selectedId).toBeNull()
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
    expect(appearance).not.toHaveAttribute("aria-current")
    await user.click(appearance)
    expect(onSelectTab).toHaveBeenCalledWith("appearance")
  })
})
