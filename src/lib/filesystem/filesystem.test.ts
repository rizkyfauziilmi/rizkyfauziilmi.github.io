import {
  copyPath,
  createFile,
  deletePath,
  findFile,
  findNode,
  HOME_PATH,
  mkdir,
  movePath,
  readdir,
  readFile,
  renamePath,
  searchPaths,
  stat,
  walkFiles,
  writeFile,
} from "@/lib/filesystem/filesystem"
import {
  FileSystemError,
  ReadOnlyFileSystemError,
} from "@/lib/filesystem/errors"
import { SKILL_FILES } from "@/lib/skills/files"

describe("virtual filesystem", () => {
  it("stats exact paths and rejects invalid ones", () => {
    expect(stat(HOME_PATH)).toMatchObject({
      kind: "directory",
      name: "rizkyfauziilmi",
    })
    expect(stat("README.md")).toMatchObject({
      kind: "file",
      format: "markdown",
    })
    expect(stat("hostname", "/etc")).toMatchObject({ kind: "file" })
    expect(stat("/home/rizkyfauziilmi/readme.md")).toBeNull()
    expect(stat("/does/not/exist")).toBeNull()
    expect(() => stat("")).toThrow(FileSystemError)
  })

  it("looks up nodes case-insensitively for the shell", () => {
    expect(findNode("/HOME/RIZKYFAUZIILMI/README.MD")).toMatchObject({
      path: `${HOME_PATH}/README.md`,
    })
    expect(findNode("Skills/Frontend.JSON")).toMatchObject({
      path: `${HOME_PATH}/skills/frontend.json`,
    })
    expect(findNode("/etc/HOSTNAME")).toMatchObject({ path: "/etc/hostname" })
    expect(findNode("missing.txt")).toBeNull()
  })

  it("resolves file nodes and returns null for missing, invalid, or directory paths", () => {
    expect(findFile("~/documents/CV.PDF")).toMatchObject({
      path: `${HOME_PATH}/Documents/cv.pdf`,
      format: "pdf",
    })
    expect(findFile("README.md")).toMatchObject({ format: "markdown" })
    expect(findFile("/missing.txt")).toBeNull()
    expect(findFile("~/Documents")).toBeNull()
    expect(findFile("")).toBeNull()
    expect(findFile("/..")).toBeNull()
  })

  it("lists directory children folders first and supports empty folders", () => {
    const rootNames = readdir("/").map((node) => node.name)
    expect(rootNames).toEqual([
      "etc",
      "home",
      "opt",
      "tmp",
      "Trash",
      "usr",
      "var",
    ])

    const home = readdir(HOME_PATH)
    expect(home.map((node) => `${node.kind}:${node.name}`)).toEqual([
      "directory:Documents",
      "directory:skills",
      "file:profile.ts",
      "file:README.md",
      "file:skills.json",
    ])
    expect(readdir("/etc").map((node) => node.name)).toEqual([
      "hostname",
      "os-release",
    ])
    expect(readdir("/var")).toEqual([])
    expect(readdir("skills").map((node) => node.name)).toEqual([
      "backend.yaml",
      "frontend.json",
      "tools.md",
    ])
  })

  it("throws typed errors when listing missing or non-directory paths", () => {
    try {
      readdir("/missing")
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(FileSystemError)
      expect(error).toMatchObject({ code: "not-found", path: "/missing" })
    }
    try {
      readdir("/etc/hostname")
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(FileSystemError)
      expect(error).toMatchObject({
        code: "not-a-directory",
        path: "/etc/hostname",
      })
    }
  })

  it("reads inline text files and matches the generated skills", () => {
    expect(readFile("README.md")).toContain("# Rizky Fauzi Ilmi")
    expect(readFile("profile.ts")).toContain("export const profile")
    expect(readFile("skills/frontend.json")).toBe(
      SKILL_FILES.find((file) => file.path === "skills/frontend.json")?.content
    )
    expect(readFile("hostname", "/etc")).toBe("kyra\n")
  })

  it("throws typed errors for missing, directory, and binary reads", () => {
    try {
      readFile("/missing.txt")
      expect.unreachable()
    } catch (error) {
      expect(error).toMatchObject({ code: "not-found", path: "/missing.txt" })
    }
    try {
      readFile("/etc")
      expect.unreachable()
    } catch (error) {
      expect(error).toMatchObject({ code: "not-a-file", path: "/etc" })
    }
  })

  it("walks files in catalog order under a directory", () => {
    const homeFiles = walkFiles()
    expect(homeFiles.map((file) => file.name)).toEqual([
      "README.md",
      "profile.ts",
      "frontend.json",
      "backend.yaml",
      "tools.md",
      "skills.json",
      "cv.pdf",
    ])
    expect(walkFiles("/etc").map((file) => file.path)).toEqual([
      "/etc/hostname",
      "/etc/os-release",
    ])
    expect(walkFiles("/").map((file) => file.name)).toEqual(
      expect.arrayContaining(["README.md", "hostname", "os-release"])
    )
    expect(() => walkFiles("README.md")).toThrow(/Not a directory/)
    expect(() => walkFiles("/missing")).toThrow(/No such file or directory/)
  })

  it("searches paths case-insensitively across the filesystem", () => {
    expect(searchPaths("")).toEqual([])
    expect(searchPaths("~")).toContain(HOME_PATH)
    expect(searchPaths("~/Doc")).toEqual([
      `${HOME_PATH}/Documents`,
      `${HOME_PATH}/Documents/cv.pdf`,
    ])
    expect(searchPaths("/etc")).toEqual([
      "/etc",
      "/etc/hostname",
      "/etc/os-release",
    ])
    expect(searchPaths("FRONTEND")).toEqual([
      `${HOME_PATH}/skills/frontend.json`,
    ])
    expect(searchPaths("profile.ts")).toEqual([`${HOME_PATH}/profile.ts`])
    expect(searchPaths("readme")).toEqual([`${HOME_PATH}/README.md`])
    expect(searchPaths("zzzz")).toEqual([])
    expect(searchPaths("/")).not.toContain("/")
  })

  it("rejects every write operation at the domain boundary", () => {
    const attempts: Array<[string, () => never, string | string[]]> = [
      ["write", () => writeFile("/home/a.txt", "x"), "/home/a.txt"],
      ["create", () => createFile("/home/b.txt"), "/home/b.txt"],
      ["create", () => createFile("/home/b.txt", "x"), "/home/b.txt"],
      ["mkdir", () => mkdir("/home/dir"), "/home/dir"],
      [
        "rename",
        () => renamePath("/home/a.txt", "/home/c.txt"),
        ["/home/a.txt", "/home/c.txt"],
      ],
      [
        "move",
        () => movePath("/home/a.txt", "/home/c.txt"),
        ["/home/a.txt", "/home/c.txt"],
      ],
      ["delete", () => deletePath("/home/a.txt"), "/home/a.txt"],
      [
        "copy",
        () => copyPath("/home/a.txt", "/home/c.txt"),
        ["/home/a.txt", "/home/c.txt"],
      ],
    ]

    for (const [operation, attempt, path] of attempts) {
      try {
        attempt()
        expect.unreachable()
      } catch (error) {
        expect(error).toBeInstanceOf(ReadOnlyFileSystemError)
        expect(error).toMatchObject({ operation })
        const expected = Array.isArray(path) ? path.join(" -> ") : path
        expect((error as ReadOnlyFileSystemError).path).toBe(expected)
        expect((error as Error).message).toContain("Read-only file system")
      }
    }
  })
})
