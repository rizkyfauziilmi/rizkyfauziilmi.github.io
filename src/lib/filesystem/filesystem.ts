import { buildDefaultCatalogInput, createCatalog } from "./catalog"
import {
  BinaryFileError,
  FileSystemError,
  ReadOnlyFileSystemError,
  type WriteOperation,
} from "./errors"
import { HOME_PATH, resolvePath } from "./path"
import type { FsFile, FsNode } from "./types"

export { HOME_PATH, ROOT_PATH } from "./path"

const CATALOG = createCatalog(buildDefaultCatalogInput())

/** Returns the node at the exact canonical path, or null when missing. */
export function stat(path: string, cwd: string = HOME_PATH): FsNode | null {
  const resolved = resolvePath(path, cwd)
  return CATALOG.nodes.get(resolved) ?? null
}

/** Case-insensitive lookup used by the terminal shell. */
export function findNode(path: string, cwd: string = HOME_PATH): FsNode | null {
  const resolved = resolvePath(path, cwd)
  return CATALOG.lowerNodes.get(resolved.toLowerCase()) ?? null
}

/** Resolves a path to a file node, returning null for missing, invalid, or directory paths. */
export function findFile(path: string, cwd: string = HOME_PATH): FsFile | null {
  try {
    const node = findNode(path, cwd)
    return node?.kind === "file" ? node : null
  } catch {
    return null
  }
}

/** Lists direct children of a directory, folders first then by name. */
export function readdir(path: string, cwd: string = HOME_PATH): FsNode[] {
  const resolved = resolvePath(path, cwd)
  const node = CATALOG.nodes.get(resolved)
  if (!node) {
    throw new FileSystemError(
      "not-found",
      resolved,
      `No such file or directory: ${path}`
    )
  }
  if (node.kind !== "directory") {
    throw new FileSystemError(
      "not-a-directory",
      resolved,
      `Not a directory: ${path}`
    )
  }
  return CATALOG.children.get(resolved) ?? []
}

/** Reads an inline text file; directories and binary assets are rejected. */
export function readFile(path: string, cwd: string = HOME_PATH): string {
  const resolved = resolvePath(path, cwd)
  const node = CATALOG.nodes.get(resolved)
  if (!node) {
    throw new FileSystemError(
      "not-found",
      resolved,
      `No such file or directory: ${path}`
    )
  }
  if (node.kind !== "file") {
    throw new FileSystemError("not-a-file", resolved, `Not a file: ${path}`)
  }
  if (node.content.source !== "inline") {
    throw new BinaryFileError(resolved, node.format, node.mime)
  }
  return node.content.text
}

/** Returns every file under a directory in catalog order. */
export function walkFiles(directory: string = HOME_PATH): FsFile[] {
  const resolved = resolvePath(directory, HOME_PATH)
  const node = CATALOG.nodes.get(resolved)
  if (!node) {
    throw new FileSystemError(
      "not-found",
      resolved,
      `No such file or directory: ${directory}`
    )
  }
  if (node.kind !== "directory") {
    throw new FileSystemError(
      "not-a-directory",
      resolved,
      `Not a directory: ${directory}`
    )
  }
  const prefix = resolved === "/" ? "/" : `${resolved}/`
  const files: FsFile[] = []
  for (const candidate of CATALOG.nodes.values()) {
    if (candidate.kind === "file" && candidate.path.startsWith(prefix)) {
      files.push(candidate)
    }
  }
  return files
}

/** Matches paths case-insensitively across the filesystem for the location bar. */
export function searchPaths(query: string): string[] {
  if (query === "") return []
  let needle = query
  if (query === "~" || query.startsWith("~/")) {
    needle = `${HOME_PATH}${query.slice(1)}`
  }
  const lowerNeedle = needle.toLowerCase()
  return [...CATALOG.nodes.values()]
    .filter(
      (node) =>
        node.path !== "/" && node.path.toLowerCase().includes(lowerNeedle)
    )
    .map((node) => node.path)
    .sort()
}

function rejectWrite(operation: WriteOperation, path: string): never {
  throw new ReadOnlyFileSystemError(operation, path)
}

/** Every write operation is rejected at the domain boundary. */
export function writeFile(path: string, content: string): never {
  void content
  return rejectWrite("write", path)
}

export function createFile(path: string, content = ""): never {
  void content
  return rejectWrite("create", path)
}

export function mkdir(path: string): never {
  return rejectWrite("mkdir", path)
}

export function renamePath(from: string, to: string): never {
  return rejectWrite("rename", `${from} -> ${to}`)
}

export function movePath(from: string, to: string): never {
  return rejectWrite("move", `${from} -> ${to}`)
}

export function deletePath(path: string): never {
  return rejectWrite("delete", path)
}

export function copyPath(from: string, to: string): never {
  return rejectWrite("copy", `${from} -> ${to}`)
}
