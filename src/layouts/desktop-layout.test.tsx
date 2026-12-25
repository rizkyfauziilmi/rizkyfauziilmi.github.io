// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { DesktopLayout } from "@/layouts/desktop-layout"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useSessionStore } from "@/store/session"
import { useWallpapersStore } from "@/store/wallpapers"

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
    window.localStorage.clear()
    document.documentElement.className = ""
    opfsMock.readWallpaperFile.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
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
})
