import { SKILL_FILES } from "@/lib/skills/files"
import { SKILL_CATEGORIES, type SkillCategoryId } from "@/lib/skills/skills"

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

const SKILL_NAMES = SKILL_CATEGORIES.flatMap((category) =>
  category.skills.map((skill) => skill.name)
)

const README_LINES = [
  "# Rizky Fauzi Ilmi",
  "",
  "Software Developer who cares about how software feels as much as how it works.",
  "",
  "This virtual workspace is a read-only showcase inside the desktop. Every skill file is generated from the same source as the terminal, so the explorer and `cat skills.json` always agree.",
  "",
  "## What is inside",
  "",
  "- `skills/frontend.json` — frontend stack as JSON",
  "- `skills/backend.yaml` — backend stack as YAML",
  "- `skills/tools.md` — tools and workflow as Markdown",
  "- `skills.json` — all skills in one file",
  "- `profile.ts` — a tiny typed profile",
  "",
  "## Quick overview",
  "",
  "| Area | Focus |",
  "| --- | --- |",
  ...SKILL_CATEGORIES.map(
    (category) =>
      `| ${category.title} | ${category.skills.map((skill) => skill.name).join(", ")} |`
  ),
  "",
  "> Open the Terminal app and try `skills --list` or `cat skills/frontend.json`.",
  "",
  "```ts",
  'const mindset = "understand the problem, earn the complexity"',
  "```",
]

const PROFILE_LINES = [
  "export const profile = {",
  '  name: "Rizky Fauzi Ilmi",',
  '  role: "Software Developer",',
  '  location: "Bandung, Indonesia",',
  `  focus: ${JSON.stringify(SKILL_NAMES)},`,
  "  openToWork: true,",
  "} as const",
]

const README_FILE: WorkspaceFile = {
  path: "README.md",
  name: "README.md",
  language: "markdown",
  content: `${README_LINES.join("\n")}\n`,
}

const PROFILE_FILE: WorkspaceFile = {
  path: "profile.ts",
  name: "profile.ts",
  language: "typescript",
  content: `${PROFILE_LINES.join("\n")}\n`,
}

/** All read-only files available in the Code app workspace. */
export const WORKSPACE_FILES: WorkspaceFile[] = [
  README_FILE,
  PROFILE_FILE,
  ...SKILL_FILES,
]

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
