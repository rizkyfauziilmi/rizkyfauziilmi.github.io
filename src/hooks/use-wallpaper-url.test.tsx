// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"

import { useWallpaperUrl } from "@/hooks/use-wallpaper-url"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useWallpapersStore } from "@/store/wallpapers"

const opfsMock = vi.hoisted(() => ({
  readWallpaperFile: vi.fn<(filename: string) => Promise<Blob>>(),
}))

vi.mock("@/lib/wallpapers/opfs", () => opfsMock)

const wallpaper: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-file",
  size: 4,
  createdAt: 1,
}

function Probe({ id }: { id: string | null }) {
  const { url, loading } = useWallpaperUrl(id)
  return <p>{loading ? "loading" : (url ?? "none")}</p>
}

describe("useWallpaperUrl", () => {
  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>

  beforeEach(() => {
    opfsMock.readWallpaperFile.mockReset()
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
    useWallpapersStore.setState({ wallpapers: [wallpaper] })
  })

  it("returns public URLs for built-in wallpapers and nothing for unknown ids", () => {
    const { rerender } = render(<Probe id="default-light" />)
    expect(screen.getByText("/orb-light.webp")).toBeInTheDocument()
    expect(opfsMock.readWallpaperFile).not.toHaveBeenCalled()

    rerender(<Probe id="missing" />)
    expect(screen.getByText("none")).toBeInTheDocument()

    rerender(<Probe id={null} />)
    expect(screen.getByText("none")).toBeInTheDocument()
  })

  it("loads a user wallpaper from OPFS, revokes it on change, and avoids stale URLs", async () => {
    let resolveFirst!: (blob: Blob) => void
    let resolveSecond!: (blob: Blob) => void
    opfsMock.readWallpaperFile
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFirst = resolve
        })
      )
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveSecond = resolve
        })
      )
    createObjectURL
      .mockReturnValueOnce("blob:first")
      .mockReturnValueOnce("blob:second")

    const { rerender, unmount } = render(<Probe id="wp-1" />)
    expect(screen.getByText("loading")).toBeInTheDocument()
    expect(opfsMock.readWallpaperFile).toHaveBeenCalledWith("wp-file")

    await act(async () => {
      resolveFirst(new Blob(["x"]))
    })
    await waitFor(() =>
      expect(screen.getByText("blob:first")).toBeInTheDocument()
    )

    rerender(<Probe id="default-light" />)
    expect(screen.getByText("/orb-light.webp")).toBeInTheDocument()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:first")

    rerender(<Probe id="wp-1" />)
    expect(screen.getByText("loading")).toBeInTheDocument()
    expect(screen.queryByText("blob:first")).not.toBeInTheDocument()

    await act(async () => {
      resolveSecond(new Blob(["y"]))
    })
    await waitFor(() =>
      expect(screen.getByText("blob:second")).toBeInTheDocument()
    )

    unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:second")
  })

  it("falls back to no URL when the OPFS read fails", async () => {
    opfsMock.readWallpaperFile.mockRejectedValue(new Error("missing"))

    render(<Probe id="wp-1" />)
    expect(screen.getByText("loading")).toBeInTheDocument()
    expect(await screen.findByText("none")).toBeInTheDocument()
    expect(createObjectURL).not.toHaveBeenCalled()
  })

  it("ignores pending loads after unmount", async () => {
    let resolveRead!: (blob: Blob) => void
    opfsMock.readWallpaperFile.mockReturnValue(
      new Promise((resolve) => {
        resolveRead = resolve
      })
    )

    const first = render(<Probe id="wp-1" />)
    first.unmount()
    await act(async () => {
      resolveRead(new Blob(["x"]))
    })
    expect(createObjectURL).not.toHaveBeenCalled()

    let rejectRead!: (error: unknown) => void
    opfsMock.readWallpaperFile.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectRead = reject
      })
    )
    const second = render(<Probe id="wp-1" />)
    second.unmount()
    await act(async () => {
      rejectRead(new Error("missing"))
    })
    expect(createObjectURL).not.toHaveBeenCalled()
  })
})
