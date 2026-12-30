import { MACHINE } from "@/lib/session/profile"
import { FileSystemError } from "./errors"

export const ROOT_PATH = "/"
export const HOME_PATH = MACHINE.paths.home
export const TRASH_PATH = "/Trash"

function normalizeSegments(source: string, original: string): string {
  const segments: string[] = []
  for (const segment of source.split("/")) {
    if (segment === "" || segment === ".") continue
    if (segment === "..") {
      if (segments.length === 0) {
        throw new FileSystemError(
          "invalid-path",
          original,
          `Path escapes root: ${original}`
        )
      }
      segments.pop()
      continue
    }
    segments.push(segment)
  }
  return segments.length === 0 ? ROOT_PATH : `/${segments.join("/")}`
}

function normalizeCwd(cwd: string): string {
  if (!cwd.startsWith("/")) {
    throw new FileSystemError(
      "invalid-path",
      cwd,
      `Working directory must be absolute: ${cwd}`
    )
  }
  return normalizeSegments(cwd, cwd)
}

/** Resolves absolute, relative, and `~` paths to a canonical Linux path. */
export function resolvePath(input: string, cwd: string = HOME_PATH): string {
  if (input === "") {
    throw new FileSystemError("invalid-path", input, "Path cannot be empty")
  }
  if (input === "~" || input.startsWith("~/")) {
    return normalizeSegments(`${HOME_PATH}${input.slice(1)}`, input)
  }
  if (input.startsWith("/")) {
    return normalizeSegments(input, input)
  }
  return normalizeSegments(`${normalizeCwd(cwd)}/${input}`, input)
}

/** Returns the parent directory of an absolute path. */
export function dirname(path: string): string {
  if (!path.startsWith("/")) {
    throw new FileSystemError(
      "invalid-path",
      path,
      `Path must be absolute: ${path}`
    )
  }
  const normalized = normalizeSegments(path, path)
  if (normalized === ROOT_PATH) return ROOT_PATH
  const slash = normalized.lastIndexOf("/")
  return slash <= 0 ? ROOT_PATH : normalized.slice(0, slash)
}

/** Returns the final segment of an absolute path, or `/` for root. */
export function basename(path: string): string {
  if (!path.startsWith("/")) {
    throw new FileSystemError(
      "invalid-path",
      path,
      `Path must be absolute: ${path}`
    )
  }
  const normalized = normalizeSegments(path, path)
  if (normalized === ROOT_PATH) return ROOT_PATH
  return normalized.slice(normalized.lastIndexOf("/") + 1)
}

/** Joins validated single-segment names onto an absolute parent path. */
export function joinPath(parent: string, ...names: string[]): string {
  let result = normalizeCwd(parent)
  for (const name of names) {
    if (name === "" || name.includes("/") || name === "." || name === "..") {
      throw new FileSystemError(
        "invalid-path",
        name,
        `Invalid path segment: ${name}`
      )
    }
    result = result === ROOT_PATH ? `/${name}` : `${result}/${name}`
  }
  return result
}
