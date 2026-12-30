import { HOME_PATH, walkFiles } from "@/lib/filesystem/filesystem"
import {
  buildWorkspaceTree,
  getWorkspaceFile,
  isWorkspaceFile,
  WORKSPACE_FILES,
  WORKSPACE_TREE,
} from "@/lib/code/workspace"
import { SKILL_FILES } from "@/lib/skills/files"

describe("workspace files", () => {
  it("includes the dummy files and every generated skill file", () => {
    const paths = WORKSPACE_FILES.map((file) => file.path)

    expect(paths).toContain("README.md")
    expect(paths).toContain("profile.ts")
    for (const file of SKILL_FILES) {
      expect(paths).toContain(file.path)
    }
    expect(new Set(paths).size).toBe(paths.length)
    expect(getWorkspaceFile("skills/frontend.json")?.categoryId).toBe(
      "frontend"
    )
  })

  it("is the editable-text projection of the shared filesystem home", () => {
    const editableFormats = new Set(["json", "yaml", "markdown", "typescript"])
    const expectedPaths = walkFiles(HOME_PATH)
      .filter((file) => editableFormats.has(file.format))
      .map((file) => file.path.slice(HOME_PATH.length + 1))

    expect(WORKSPACE_FILES.map((file) => file.path)).toEqual(expectedPaths)
    expect(expectedPaths).not.toContain("Documents/cv.pdf")
  })

  it("groups nested files under top-level folders", () => {
    const tree = buildWorkspaceTree()

    expect(tree.folders.map((folder) => folder.name)).toEqual(["skills"])
    expect(tree.folders[0].files.map((file) => file.name)).toEqual([
      "frontend.json",
      "backend.yaml",
      "tools.md",
    ])
    expect(tree.rootFiles.map((file) => file.name)).toEqual([
      "README.md",
      "profile.ts",
      "skills.json",
    ])
  })

  it("looks up files by path and rejects unknown paths", () => {
    expect(isWorkspaceFile("skills/frontend.json")).toBe(true)
    expect(isWorkspaceFile("nope.ts")).toBe(false)
    expect(getWorkspaceFile("README.md")?.language).toBe("markdown")
    expect(getWorkspaceFile("nope.ts")).toBeNull()
    expect(WORKSPACE_TREE.folders).toHaveLength(1)
  })
})
