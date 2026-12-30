import {
  basename,
  dirname,
  HOME_PATH,
  joinPath,
  resolvePath,
  ROOT_PATH,
} from "@/lib/filesystem/path"
import { FileSystemError } from "@/lib/filesystem/errors"
import { MACHINE } from "@/lib/session/profile"

describe("filesystem paths", () => {
  it("matches the machine home directory", () => {
    expect(HOME_PATH).toBe(MACHINE.paths.home)
    expect(ROOT_PATH).toBe("/")
  })

  it("resolves absolute, relative, and tilde paths", () => {
    expect(resolvePath("/")).toBe("/")
    expect(resolvePath("/etc//hostname/")).toBe("/etc/hostname")
    expect(resolvePath("/etc/./hostname")).toBe("/etc/hostname")
    expect(resolvePath("/home/rizkyfauziilmi/../rizkyfauziilmi")).toBe(
      "/home/rizkyfauziilmi"
    )
    expect(resolvePath("~")).toBe(HOME_PATH)
    expect(resolvePath("~/skills/frontend.json")).toBe(
      `${HOME_PATH}/skills/frontend.json`
    )
    expect(resolvePath("skills/frontend.json")).toBe(
      `${HOME_PATH}/skills/frontend.json`
    )
    expect(resolvePath("./profile.ts")).toBe(`${HOME_PATH}/profile.ts`)
    expect(resolvePath("../etc", "/home/rizkyfauziilmi/skills")).toBe(
      "/home/rizkyfauziilmi/etc"
    )
    expect(resolvePath("etc", "/")).toBe("/etc")
  })

  it("rejects empty paths, traversal above root, and invalid cwd", () => {
    expect(() => resolvePath("")).toThrow(FileSystemError)
    expect(() => resolvePath("/..")).toThrow(/escapes root/)
    expect(() => resolvePath("/etc/../..")).toThrow(/escapes root/)
    expect(() => resolvePath("../../..", "/home")).toThrow(/escapes root/)
    expect(() => resolvePath("x", "relative/dir")).toThrow(/must be absolute/)
  })

  it("derives dirname and basename from absolute paths", () => {
    expect(dirname("/")).toBe("/")
    expect(dirname("/etc")).toBe("/")
    expect(dirname("/etc/hostname")).toBe("/etc")
    expect(basename("/")).toBe("/")
    expect(basename("/etc")).toBe("etc")
    expect(basename("/etc/hostname")).toBe("hostname")
    expect(() => dirname("etc")).toThrow(/must be absolute/)
    expect(() => basename("etc")).toThrow(/must be absolute/)
  })

  it("joins validated path segments", () => {
    expect(joinPath("/", "etc")).toBe("/etc")
    expect(joinPath("/home/rizkyfauziilmi", "skills", "a.json")).toBe(
      "/home/rizkyfauziilmi/skills/a.json"
    )
    expect(joinPath("/home/rizkyfauziilmi/", "Documents")).toBe(
      "/home/rizkyfauziilmi/Documents"
    )
    expect(joinPath("/etc")).toBe("/etc")
    expect(() => joinPath("relative", "a")).toThrow(/must be absolute/)
    for (const bad of ["", "a/b", ".", ".."]) {
      expect(() => joinPath("/home", bad)).toThrow(/Invalid path segment/)
    }
  })
})
