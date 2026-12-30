import { BinaryFileError } from "@/lib/filesystem/errors"

const HOME = "/home/rizkyfauziilmi"

vi.mock("@/lib/filesystem/assets", () => ({
  STATIC_ASSET_FILES: [
    {
      path: "/home/rizkyfauziilmi/Documents/cv.pdf",
      publicPath: "files/cv.pdf",
      mime: "application/pdf",
      size: 2048,
    },
    {
      path: "/home/rizkyfauziilmi/Documents/photo.png",
      publicPath: "files/photo.png",
      mime: "image/png",
      size: 512,
    },
  ],
}))

describe("virtual filesystem with static assets", () => {
  it("exposes public assets as read-only nodes with same-origin URLs", async () => {
    const { stat, findNode, readdir, walkFiles } =
      await import("@/lib/filesystem/filesystem")

    const pdf = stat("/home/rizkyfauziilmi/Documents/cv.pdf")
    expect(pdf).toMatchObject({
      kind: "file",
      format: "pdf",
      mime: "application/pdf",
      size: 2048,
      content: {
        source: "asset",
        publicPath: "files/cv.pdf",
        url: "/files/cv.pdf",
      },
    })
    expect(findNode("~/documents/CV.PDF")?.name).toBe("cv.pdf")
    expect(readdir(`${HOME}/Documents`).map((node) => node.name)).toEqual([
      "cv.pdf",
      "photo.png",
    ])
    expect(walkFiles().map((file) => file.name)).toEqual(
      expect.arrayContaining(["cv.pdf", "photo.png"])
    )
  })

  it("rejects text reads on PDF and binary assets with typed errors", async () => {
    const { readFile } = await import("@/lib/filesystem/filesystem")

    try {
      readFile("/home/rizkyfauziilmi/Documents/cv.pdf")
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(BinaryFileError)
      expect(error).toMatchObject({
        code: "binary-file",
        path: "/home/rizkyfauziilmi/Documents/cv.pdf",
        format: "pdf",
        mime: "application/pdf",
      })
    }
    try {
      readFile("/home/rizkyfauziilmi/Documents/photo.png")
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(BinaryFileError)
      expect(error).toMatchObject({ format: "binary", mime: "image/png" })
    }
  })
})
