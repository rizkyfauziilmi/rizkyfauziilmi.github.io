// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { DesktopLayout } from "@/layouts/desktop-layout"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useAuthStore } from "@/store/auth"
import { useSessionStore } from "@/store/session"
import { useWallpapersStore } from "@/store/wallpapers"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

const opfsMock = vi.hoisted(() => ({
  readWallpaperFile: vi.fn<(filename: string) => Promise<Blob>>(),
}))

vi.mock("@/lib/wallpapers/opfs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/wallpapers/opfs")>()
  return { ...actual, readWallpaperFile: opfsMock.readWallpaperFile }
})

const wallpaper: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-file",
  size: 4,
  createdAt: 1,
}

function renderShell() {
  return render(
    <ThemeProvider disableTransitionOnChange={false}>
      <DesktopLayout />
    </ThemeProvider>
  )
}

function getShell(container: HTMLElement) {
  return container.firstElementChild?.firstElementChild as HTMLElement
}

describe("DesktopLayout", () => {
  beforeEach(() => {
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
    window.localStorage.clear()
    document.documentElement.className = ""
    opfsMock.readWallpaperFile.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("shows onboarding instead of the desktop until setup is complete", async () => {
    useAuthStore.setState({ passwordHash: null, onboarded: false })
    renderShell()

    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Create your password" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("banner")).not.toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Dock" })).not.toBeInTheDocument()
    await act(async () => {})
  })

  it("renders the shell and marks it inert unless the desktop is active", () => {
    const { container, unmount } = renderShell()
    const shell = getShell(container)

    expect(shell).toHaveAttribute("inert")
    expect(shell).toHaveAttribute("aria-hidden", "true")

    act(() => {
      useSessionStore.setState({ screen: "desktop" })
    })
    expect(shell).not.toHaveAttribute("inert")
    expect(shell).toHaveAttribute("aria-hidden", "false")
    expect(screen.getByRole("banner")).toBeInTheDocument()
    expect(screen.getByRole("list", { name: "Dock" })).toBeInTheDocument()

    unmount()
  })

  it("applies a selected user wallpaper from OPFS and revokes it on unmount", async () => {
    const createObjectURL = vi.fn(() => "blob:custom")
    const revokeObjectURL = vi.fn()
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    })
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [wallpaper],
    })
    opfsMock.readWallpaperFile.mockResolvedValue(new Blob(["x"]))

    const { container, unmount } = renderShell()
    const root = container.firstElementChild as HTMLElement

    await waitFor(() =>
      expect(root.style.backgroundImage).toContain("blob:custom")
    )
    expect(opfsMock.readWallpaperFile).toHaveBeenCalledWith("wp-file")
    expect(createObjectURL).toHaveBeenCalledTimes(1)

    unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:custom")
  })

  it("keeps the CSS default wallpaper when a user wallpaper file is missing", async () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [wallpaper],
    })
    opfsMock.readWallpaperFile.mockRejectedValue(new Error("missing"))

    const { container, unmount } = renderShell()
    const root = container.firstElementChild as HTMLElement

    await waitFor(() =>
      expect(opfsMock.readWallpaperFile).toHaveBeenCalledWith("wp-file")
    )
    expect(root.style.backgroundImage).toBe("")

    unmount()
  })

  it("resolves the system wallpaper per theme and applies the selected fit", () => {
    useWallpapersStore.setState({
      selectedId: "default-system",
      fit: "contain",
    })

    const { container, unmount } = renderShell()
    const root = container.firstElementChild as HTMLElement

    expect(root.style.backgroundImage).toContain("/orb-light.webp")
    expect(root.style.backgroundSize).toBe("contain")
    expect(root.style.backgroundRepeat).toBe("no-repeat")
    expect(root.style.backgroundPosition).toBe("center center")
    unmount()

    window.localStorage.setItem("theme", "dark")
    const darkRender = renderShell()
    const darkRoot = darkRender.container.firstElementChild as HTMLElement
    expect(darkRoot.style.backgroundImage).toContain("/orb-dark.png")
    darkRender.unmount()
  })

  it("advances the user wallpaper slideshow on its interval", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    const second: UserWallpaper = {
      id: "wp-2",
      name: "second.png",
      mime: "image/png",
      filename: "wp-2-file",
      size: 4,
      createdAt: 2,
    }
    useWallpapersStore.setState({
      wallpapers: [wallpaper, second],
      selectedId: "wp-1",
      slideshowEnabled: true,
      slideshowIntervalMs: 15_000,
      nextSlideAt: 25_000,
    })
    opfsMock.readWallpaperFile.mockResolvedValue(new Blob(["x"]))

    const { unmount } = renderShell()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(useWallpapersStore.getState().selectedId).toBe("wp-2")
    expect(useWallpapersStore.getState().nextSlideAt).toBe(40_000)

    unmount()
    vi.useRealTimers()
  })
})
