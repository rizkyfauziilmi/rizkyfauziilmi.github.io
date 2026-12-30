import {
  buildDefaultCatalogInput,
  createCatalog,
  INLINE_MIME_TYPES,
  type Catalog,
  type CatalogInput,
} from "@/lib/filesystem/catalog"
import { FileSystemError } from "@/lib/filesystem/errors"
import { HOME_PATH } from "@/lib/filesystem/path"
import type { FsFile, FsNode } from "@/lib/filesystem/types"

function baseInput(overrides: Partial<CatalogInput> = {}): CatalogInput {
  return {
    home: "/home/test",
    inlineFiles: [],
    directories: [],
    assets: [],
    ...overrides,
  }
}

function childNames(nodes: FsNode[]) {
  return nodes.map((node) => `${node.kind}:${node.name}`)
}

function fileAt(catalog: Catalog, path: string): FsFile {
  const node = catalog.nodes.get(path)
  if (!node || node.kind !== "file") {
    throw new Error(`Missing file: ${path}`)
  }
  return node
}

describe("filesystem catalog", () => {
  it("builds directories, inline files, and asset nodes", () => {
    const catalog = createCatalog(
      baseInput({
        directories: ["/home/test/Documents", "/etc", "/home/test"],
        inlineFiles: [
          {
            path: "/home/test/README.md",
            format: "markdown",
            text: "# Hi",
            categoryId: "frontend",
          },
          {
            path: "/home/test/coffee.log",
            format: "text",
            text: "brew",
          },
        ],
        assets: [
          {
            path: "/home/test/Documents/cv.pdf",
            publicPath: "files/cv.pdf",
            mime: "application/pdf",
            size: 1234,
          },
          {
            path: "/home/test/Documents/photo.png",
            publicPath: "files/photo.png",
            mime: "image/png",
            size: 42,
          },
        ],
      })
    )

    const readme = catalog.nodes.get("/home/test/README.md")
    expect(readme).toMatchObject({
      kind: "file",
      name: "README.md",
      format: "markdown",
      mime: INLINE_MIME_TYPES.markdown,
      size: 4,
      categoryId: "frontend",
      content: { source: "inline", text: "# Hi" },
    })
    expect(fileAt(catalog, "/home/test/coffee.log").categoryId).toBeNull()
    expect(catalog.lowerNodes.get("/home/test/readme.md")?.name).toBe(
      "README.md"
    )
    expect(catalog.nodes.get("/home/test/Documents/cv.pdf")).toMatchObject({
      kind: "file",
      format: "pdf",
      mime: "application/pdf",
      size: 1234,
      content: {
        source: "asset",
        publicPath: "files/cv.pdf",
        url: "/files/cv.pdf",
      },
    })
    expect(catalog.nodes.get("/home/test/Documents/photo.png")).toMatchObject({
      format: "binary",
    })
    expect(catalog.nodes.get("/etc")).toMatchObject({
      kind: "directory",
      name: "etc",
    })
    expect(catalog.nodes.get("/home/test/Documents")).toMatchObject({
      kind: "directory",
    })
  })

  it("sorts directory children folders first then by case-insensitive name", () => {
    const catalog = createCatalog(
      baseInput({
        directories: ["/home/test/Projects", "/home/test/Documents"],
        inlineFiles: [
          { path: "/home/test/Beta.txt", format: "text", text: "b" },
          { path: "/home/test/alpha.txt", format: "text", text: "a" },
        ],
      })
    )

    expect(childNames(catalog.children.get("/home/test") ?? [])).toEqual([
      "directory:Documents",
      "directory:Projects",
      "file:alpha.txt",
      "file:Beta.txt",
    ])
    expect(
      catalog.children.get("/home/test")?.map((n) => n.path)
    ).not.toContain("/")
  })

  it("rejects invalid and non-canonical paths", () => {
    expect(() => createCatalog(baseInput({ home: "home/test" }))).toThrow(
      /must be absolute/
    )
    expect(() => createCatalog(baseInput({ home: "/" }))).toThrow(
      /Home cannot be root/
    )
    expect(() => createCatalog(baseInput({ home: "/home/../test" }))).toThrow(
      /not canonical/
    )
    expect(() => createCatalog(baseInput({ directories: ["etc"] }))).toThrow(
      /must be absolute/
    )
    expect(() => createCatalog(baseInput({ directories: ["/etc/"] }))).toThrow(
      /not canonical/
    )
    expect(() =>
      createCatalog(
        baseInput({
          inlineFiles: [{ path: "README.md", format: "text", text: "x" }],
        })
      )
    ).toThrow(/must be absolute/)
    expect(() =>
      createCatalog(
        baseInput({
          inlineFiles: [
            { path: "/home/test/./a.txt", format: "text", text: "x" },
          ],
        })
      )
    ).toThrow(/not canonical/)
  })

  it("rejects case-insensitive path collisions and duplicates", () => {
    expect(() =>
      createCatalog(baseInput({ directories: ["/HOME/test"] }))
    ).toThrow(/collides with \/home\/test/)
    expect(() =>
      createCatalog(
        baseInput({
          inlineFiles: [
            { path: "/home/test/a.txt", format: "text", text: "one" },
            { path: "/home/test/a.txt", format: "text", text: "two" },
          ],
        })
      )
    ).toThrow(/Duplicate path/)
    expect(() =>
      createCatalog(
        baseInput({
          directories: ["/home/test/README.md"],
          inlineFiles: [
            { path: "/home/test/README.md", format: "text", text: "x" },
          ],
        })
      )
    ).toThrow(/Duplicate path/)
  })

  it("validates static asset entries", () => {
    const asset = {
      path: "/home/test/Documents/cv.pdf",
      publicPath: "files/cv.pdf",
      mime: "application/pdf",
      size: 10,
    }
    expect(() =>
      createCatalog(baseInput({ assets: [{ ...asset, mime: "  " }] }))
    ).toThrow(/mime is required/)
    expect(() =>
      createCatalog(baseInput({ assets: [{ ...asset, size: Number.NaN }] }))
    ).toThrow(/Invalid asset size/)
    expect(() =>
      createCatalog(baseInput({ assets: [{ ...asset, size: -1 }] }))
    ).toThrow(/Invalid asset size/)

    for (const publicPath of [
      "",
      "/files/cv.pdf",
      "files//cv.pdf",
      "files/cv.pdf/",
      "files/./cv.pdf",
      "files/../cv.pdf",
    ]) {
      expect(() =>
        createCatalog(baseInput({ assets: [{ ...asset, publicPath }] }))
      ).toThrow(FileSystemError)
    }
    expect(() =>
      createCatalog(baseInput({ assets: [{ ...asset, path: "files/cv.pdf" }] }))
    ).toThrow(/must be absolute/)
  })

  it("builds the default Linux-style portfolio catalog", () => {
    const input = buildDefaultCatalogInput()
    const catalog = createCatalog(input)

    expect(input.home).toBe(HOME_PATH)
    expect(input.directories).toEqual([
      `${HOME_PATH}/Documents`,
      `${HOME_PATH}/Projects`,
      "/etc",
      "/usr",
      "/var",
      "/tmp",
      "/opt",
    ])
    const home = catalog.children.get(HOME_PATH) ?? []
    expect(home.map((node) => node.name)).toEqual([
      "Documents",
      "Projects",
      "skills",
      "coffee.log",
      "profile.ts",
      "README.md",
      "secret.txt",
      "skills.json",
    ])
    expect(catalog.children.get("/usr")).toBeUndefined()
    expect(childNames(catalog.children.get("/") ?? [])).toEqual([
      "directory:etc",
      "directory:home",
      "directory:opt",
      "directory:tmp",
      "directory:usr",
      "directory:var",
    ])
    expect(
      catalog.nodes.get(`${HOME_PATH}/skills/frontend.json`)
    ).toMatchObject({
      kind: "file",
      format: "json",
      categoryId: "frontend",
    })
    expect(fileAt(catalog, "/etc/hostname").content).toMatchObject({
      source: "inline",
    })
  })
})
