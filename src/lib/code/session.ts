import { isWorkspaceFile, WORKSPACE_TREE } from "@/lib/code/workspace"

/** Persisted editor layout for one Code window. */
export type EditorSession = {
  openFiles: string[]
  activeFileId: string | null
  expandedFolders: string[]
}

const DEFAULT_OPEN_FILES = ["README.md", "skills/frontend.json"]
const DEFAULT_ACTIVE_FILE = "skills/frontend.json"
const DEFAULT_EXPANDED_FOLDERS = ["skills"]
const KNOWN_FOLDERS = new Set(
  WORKSPACE_TREE.folders.map((folder) => folder.path)
)

/** Creates the default editor session with README and highlighted frontend JSON open. */
export function createInitialEditorSession(): EditorSession {
  return {
    openFiles: [...DEFAULT_OPEN_FILES],
    activeFileId: DEFAULT_ACTIVE_FILE,
    expandedFolders: [...DEFAULT_EXPANDED_FOLDERS],
  }
}

/** Drops stale/duplicate persisted paths and guarantees a valid active tab. */
export function normalizeEditorSession(session: EditorSession): EditorSession {
  const openFiles = [...new Set(session.openFiles.filter(isWorkspaceFile))]
  const activeFileId =
    session.activeFileId && openFiles.includes(session.activeFileId)
      ? session.activeFileId
      : (openFiles[0] ?? null)
  const expandedFolders = [
    ...new Set(
      session.expandedFolders.filter((folder) => KNOWN_FOLDERS.has(folder))
    ),
  ]

  if (
    openFiles.length === session.openFiles.length &&
    activeFileId === session.activeFileId &&
    expandedFolders.length === session.expandedFolders.length
  ) {
    return session
  }

  return { openFiles, activeFileId, expandedFolders }
}

function folderOf(path: string) {
  const slash = path.indexOf("/")
  return slash === -1 ? null : path.slice(0, slash)
}

/** Opens a file as a tab (once) and activates it, expanding its parent folder. */
export function openEditorFile(
  session: EditorSession,
  path: string
): EditorSession {
  if (!isWorkspaceFile(path)) return session
  const openFiles = session.openFiles.includes(path)
    ? session.openFiles
    : [...session.openFiles, path]
  const folder = folderOf(path)
  const expandedFolders =
    folder &&
    KNOWN_FOLDERS.has(folder) &&
    !session.expandedFolders.includes(folder)
      ? [...session.expandedFolders, folder]
      : session.expandedFolders

  if (
    openFiles === session.openFiles &&
    expandedFolders === session.expandedFolders &&
    session.activeFileId === path
  ) {
    return session
  }

  return { ...session, openFiles, activeFileId: path, expandedFolders }
}

/** Activates an already-open file tab. */
export function selectEditorFile(
  session: EditorSession,
  path: string
): EditorSession {
  if (!session.openFiles.includes(path) || session.activeFileId === path) {
    return session
  }
  return { ...session, activeFileId: path }
}

/** Closes an open tab and selects the nearest remaining tab when it was active. */
export function closeEditorFile(
  session: EditorSession,
  path: string
): EditorSession {
  const index = session.openFiles.indexOf(path)
  if (index === -1) return session
  const openFiles = session.openFiles.filter((file) => file !== path)
  if (session.activeFileId !== path) {
    return { ...session, openFiles }
  }
  const nextActive = openFiles[Math.min(index, openFiles.length - 1)] ?? null
  return { ...session, openFiles, activeFileId: nextActive }
}

/** Collapses or expands an explorer folder. */
export function toggleEditorFolder(
  session: EditorSession,
  folder: string
): EditorSession {
  if (!KNOWN_FOLDERS.has(folder)) return session
  const expandedFolders = session.expandedFolders.includes(folder)
    ? session.expandedFolders.filter((entry) => entry !== folder)
    : [...session.expandedFolders, folder]
  return { ...session, expandedFolders }
}
