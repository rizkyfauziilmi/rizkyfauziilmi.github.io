import type { FileFormat } from "./types"

export type FileSystemErrorCode =
  | "invalid-path"
  | "not-found"
  | "not-a-file"
  | "not-a-directory"
  | "binary-file"

/** Typed domain error raised by read operations and path validation. */
export class FileSystemError extends Error {
  readonly code: FileSystemErrorCode
  readonly path: string

  constructor(code: FileSystemErrorCode, path: string, message: string) {
    super(message)
    this.name = "FileSystemError"
    this.code = code
    this.path = path
  }
}

export type WriteOperation =
  "write" | "create" | "mkdir" | "rename" | "move" | "delete" | "copy"

/** Raised by every write attempt on the read-only virtual filesystem. */
export class ReadOnlyFileSystemError extends Error {
  readonly operation: WriteOperation
  readonly path: string

  constructor(operation: WriteOperation, path: string) {
    super(`Read-only file system: cannot ${operation} '${path}'`)
    this.name = "ReadOnlyFileSystemError"
    this.operation = operation
    this.path = path
  }
}

/** Raised when reading a non-text (asset) file as text. */
export class BinaryFileError extends FileSystemError {
  readonly format: FileFormat
  readonly mime: string

  constructor(path: string, format: FileFormat, mime: string) {
    super("binary-file", path, `${path} is not a text file (${mime})`)
    this.name = "BinaryFileError"
    this.format = format
    this.mime = mime
  }
}
