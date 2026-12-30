import { HOME_PATH, readFile, walkFiles } from "@/lib/filesystem/filesystem"
import type { FileFormat, FsFile } from "@/lib/filesystem/types"
import type { SkillCategoryId } from "@/lib/skills/skills"

/** Language identifiers supported by the Code workspace files. */
export type WorkspaceLanguage = "json" | "yaml" | "markdown" | "typescript"

/** A read-only virtual file shown in the Code explorer and editor. */
export type WorkspaceFile = {
  path: string
  name: string
  language: WorkspaceLanguage
  content: string
  categoryId?: SkillCategoryId | null
}

/** Top-level folder grouping shown in the explorer when it has nested files. */
export type WorkspaceFolder = {
  name: string
  path: string
  files: WorkspaceFile[]
}

/** Explorer layout split into collapsible folders and root-level files. */
export type WorkspaceTree = {
  folders: WorkspaceFolder[]
  rootFiles: WorkspaceFile[]
}

const HOME_PREFIX = `${HOME_PATH}/`

function toWorkspaceLanguage(format: FileFormat): WorkspaceLanguage | null {
  switch (format) {
    case "json":
    case "yaml":
    case "markdown":
    case "typescript":
      return format
    default:
      return null
  }
}

function toWorkspaceFile(file: FsFile): WorkspaceFile | null {
  const language = toWorkspaceLanguage(file.format)
  if (!language) return null
  return {
    path: file.path.slice(HOME_PREFIX.length),
    name: file.name,
    language,
    content: readFile(file.path),
    categoryId: file.categoryId,
  }
}

/** All read-only files available in the Code app workspace. */
export const WORKSPACE_FILES: WorkspaceFile[] = walkFiles(HOME_PATH)
  .map(toWorkspaceFile)
  .filter((file): file is WorkspaceFile => file !== null)

/** Workspace files keyed by their virtual path. */
export const WORKSPACE_FILE_BY_PATH: Record<string, WorkspaceFile> =
  Object.fromEntries(WORKSPACE_FILES.map((file) => [file.path, file]))

/** Returns true when `path` exists in the virtual workspace. */
export function isWorkspaceFile(path: string): boolean {
  return path in WORKSPACE_FILE_BY_PATH
}

/** Looks up a workspace file, or returns null for unknown paths. */
export function getWorkspaceFile(path: string): WorkspaceFile | null {
  return WORKSPACE_FILE_BY_PATH[path] ?? null
}

/** Splits files into top-level folders and root-level files for the explorer. */
export function buildWorkspaceTree(
  files: WorkspaceFile[] = WORKSPACE_FILES
): WorkspaceTree {
  const rootFiles: WorkspaceFile[] = []
  const folders = new Map<string, WorkspaceFile[]>()

  for (const file of files) {
    const slash = file.path.indexOf("/")
    if (slash === -1) {
      rootFiles.push(file)
      continue
    }
    const folderName = file.path.slice(0, slash)
    const existing = folders.get(folderName) ?? []
    existing.push(file)
    folders.set(folderName, existing)
  }

  return {
    folders: [...folders.entries()].map(([name, folderFiles]) => ({
      name,
      path: name,
      files: folderFiles,
    })),
    rootFiles,
  }
}

/** Prebuilt explorer tree for the static virtual workspace. */
export const WORKSPACE_TREE = buildWorkspaceTree()
