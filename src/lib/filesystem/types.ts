import type { SkillCategoryId } from "@/lib/skills/skills"

/** File formats recognized by the virtual filesystem. */
export type FileFormat =
  "text" | "markdown" | "json" | "yaml" | "typescript" | "pdf" | "binary"

/** Formats stored as inline UTF-8 text in the catalog. */
export type InlineFileFormat = Exclude<FileFormat, "pdf" | "binary">

/** File content stored inline in the catalog. */
export type InlineContent = {
  source: "inline"
  text: string
}

/** File content served from a static asset under `public/`. */
export type AssetContent = {
  source: "asset"
  publicPath: string
  url: string
}

export type FileContent = InlineContent | AssetContent

type NodeBase = {
  path: string
  name: string
}

export type FsFile = NodeBase & {
  kind: "file"
  format: FileFormat
  mime: string
  size: number
  content: FileContent
  categoryId: SkillCategoryId | null
}

export type FsDirectory = NodeBase & {
  kind: "directory"
}

export type FsNode = FsFile | FsDirectory

/** A file under `public/` exposed in the virtual filesystem. */
export type StaticAssetEntry = {
  /** Canonical virtual path, e.g. `/home/rizkyfauziilmi/Documents/cv.pdf`. */
  path: string
  /** Path relative to `public/`, e.g. `files/cv.pdf`. */
  publicPath: string
  mime: string
  /** Byte size of the file under `public/`. */
  size: number
}

/** Seed for an inline catalog file. */
export type InlineFileSpec = {
  path: string
  format: InlineFileFormat
  text: string
  categoryId?: SkillCategoryId | null
}
