import { SKILL_FILES } from "@/lib/skills/files"
import { SKILL_CATEGORIES } from "@/lib/skills/skills"
import { MACHINE } from "@/lib/session/profile"
import { STATIC_ASSET_FILES } from "./assets"
import { FileSystemError } from "./errors"
import {
  basename,
  dirname,
  HOME_PATH,
  joinPath,
  resolvePath,
  ROOT_PATH,
} from "./path"
import type {
  FsDirectory,
  FsFile,
  FsNode,
  InlineFileFormat,
  InlineFileSpec,
  StaticAssetEntry,
} from "./types"

export const INLINE_MIME_TYPES: Record<InlineFileFormat, string> = {
  text: "text/plain",
  markdown: "text/markdown",
  json: "application/json",
  yaml: "application/yaml",
  typescript: "text/typescript",
}

export type CatalogInput = {
  home: string
  inlineFiles: readonly InlineFileSpec[]
  directories: readonly string[]
  assets: readonly StaticAssetEntry[]
}

export type Catalog = {
  home: string
  nodes: ReadonlyMap<string, FsNode>
  lowerNodes: ReadonlyMap<string, FsNode>
  children: ReadonlyMap<string, FsNode[]>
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

function buildReadmeContent() {
  return `${README_LINES.join("\n")}\n`
}

function buildProfileContent() {
  return `${PROFILE_LINES.join("\n")}\n`
}

function assertCanonical(path: string): string {
  if (!path.startsWith(ROOT_PATH)) {
    throw new FileSystemError(
      "invalid-path",
      path,
      `Path must be absolute: ${path}`
    )
  }
  if (resolvePath(path, ROOT_PATH) !== path) {
    throw new FileSystemError(
      "invalid-path",
      path,
      `Path is not canonical: ${path}`
    )
  }
  return path
}

function publicAssetUrl(publicPath: string): string {
  const segments = publicPath.split("/")
  if (
    publicPath === "" ||
    publicPath.startsWith("/") ||
    segments.some(
      (segment) => segment === "" || segment === "." || segment === ".."
    )
  ) {
    throw new FileSystemError(
      "invalid-path",
      publicPath,
      `Invalid public asset path: ${publicPath}`
    )
  }
  return `/${publicPath}`
}

function compareNodes(a: FsNode, b: FsNode): number {
  if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1
  return a.name.toLowerCase().localeCompare(b.name.toLowerCase(), "en")
}

/** Builds the unique node index and sorted directory children for a catalog. */
export function createCatalog(input: CatalogInput): Catalog {
  const home = assertCanonical(input.home)
  if (home === ROOT_PATH) {
    throw new FileSystemError("invalid-path", home, "Home cannot be root")
  }

  const nodes = new Map<string, FsNode>()
  const lowerNodes = new Map<string, FsNode>()
  const root: FsDirectory = {
    kind: "directory",
    path: ROOT_PATH,
    name: ROOT_PATH,
  }
  nodes.set(ROOT_PATH, root)
  lowerNodes.set(ROOT_PATH, root)

  const addDirectory = (rawPath: string) => {
    const path = assertCanonical(rawPath)
    if (path === ROOT_PATH) return
    if (nodes.has(path)) return
    const collision = lowerNodes.get(path.toLowerCase())
    if (collision) {
      throw new FileSystemError(
        "invalid-path",
        path,
        `Path collides with ${collision.path}`
      )
    }
    addDirectory(dirname(path))
    const node: FsDirectory = { kind: "directory", path, name: basename(path) }
    nodes.set(path, node)
    lowerNodes.set(path.toLowerCase(), node)
  }

  const addFile = (node: FsFile) => {
    const collision = lowerNodes.get(node.path.toLowerCase())
    if (collision) {
      throw new FileSystemError(
        "invalid-path",
        node.path,
        `Duplicate path: ${collision.path}`
      )
    }
    addDirectory(dirname(node.path))
    nodes.set(node.path, node)
    lowerNodes.set(node.path.toLowerCase(), node)
  }

  addDirectory(home)
  for (const directory of input.directories) addDirectory(directory)

  for (const spec of input.inlineFiles) {
    const path = assertCanonical(spec.path)
    addFile({
      kind: "file",
      path,
      name: basename(path),
      format: spec.format,
      mime: INLINE_MIME_TYPES[spec.format],
      size: new TextEncoder().encode(spec.text).length,
      content: { source: "inline", text: spec.text },
      categoryId: spec.categoryId ?? null,
    })
  }

  for (const asset of input.assets) {
    const path = assertCanonical(asset.path)
    const mime = asset.mime.trim()
    if (mime === "") {
      throw new FileSystemError(
        "invalid-path",
        path,
        `Asset mime is required: ${path}`
      )
    }
    if (!Number.isFinite(asset.size) || asset.size < 0) {
      throw new FileSystemError(
        "invalid-path",
        path,
        `Invalid asset size: ${path}`
      )
    }
    const url = publicAssetUrl(asset.publicPath)
    addFile({
      kind: "file",
      path,
      name: basename(path),
      format: mime.toLowerCase() === "application/pdf" ? "pdf" : "binary",
      mime,
      size: asset.size,
      content: { source: "asset", publicPath: asset.publicPath, url },
      categoryId: null,
    })
  }

  const children = new Map<string, FsNode[]>()
  for (const node of nodes.values()) {
    if (node.path === ROOT_PATH) continue
    const parent = dirname(node.path)
    const list = children.get(parent) ?? []
    list.push(node)
    children.set(parent, list)
  }
  for (const list of children.values()) list.sort(compareNodes)

  return { home, nodes, lowerNodes, children }
}

/** Seeds for the default virtual filesystem shared by every app. */
export function buildDefaultCatalogInput(): CatalogInput {
  const home = HOME_PATH
  const inlineFiles: InlineFileSpec[] = [
    {
      path: joinPath(home, "README.md"),
      format: "markdown",
      text: buildReadmeContent(),
    },
    {
      path: joinPath(home, "profile.ts"),
      format: "typescript",
      text: buildProfileContent(),
    },
    ...SKILL_FILES.map((file) => ({
      path: resolvePath(file.path, home),
      format: file.language,
      text: file.content,
      categoryId: file.categoryId,
    })),
    {
      path: joinPath(home, "secret.txt"),
      format: "text",
      text: "You found the terminal.\nThe real portfolio lives in Finder, Library, Mail, and Browser.",
    },
    {
      path: joinPath(home, "coffee.log"),
      format: "text",
      text: "03:00 brew --strong\n03:02 compile\n03:03 compile\n03:04 ship it",
    },
    {
      path: "/etc/hostname",
      format: "text",
      text: `${MACHINE.hostname}\n`,
    },
    {
      path: "/etc/os-release",
      format: "text",
      text: `NAME="${MACHINE.osName}"\nVERSION="${MACHINE.osVersion}"\n`,
    },
  ]

  return {
    home,
    inlineFiles,
    directories: [
      joinPath(home, "Documents"),
      joinPath(home, "Projects"),
      "/etc",
      "/usr",
      "/var",
      "/tmp",
      "/opt",
    ],
    assets: STATIC_ASSET_FILES,
  }
}
