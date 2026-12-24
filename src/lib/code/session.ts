import { isWorkspaceFile, WORKSPACE_TREE } from "@/lib/code/workspace"

/** Resizable panels in the Code workspace whose sizes are persisted per window. */
export type EditorPanel = "explorer" | "terminal"

/** Percentage bounds and default size for each persisted Code panel. */
export const EDITOR_PANEL_LIMITS: Record<
  EditorPanel,
  { min: number; max: number; default: number }
> = {
  explorer: { min: 18, max: 42, default: 26 },
  terminal: { min: 15, max: 70, default: 28 },
}

/** Persisted editor layout for one Code window. */
export type EditorSession = {
  openFiles: string[]
  activeFileId: string | null
  expandedFolders: string[]
  terminalOpen: boolean
  /** Explorer width as a percentage of the Code content area. */
  explorerSize: number
  /** Terminal height as a percentage of the editor/terminal split. */
  terminalSize: number
}

const DEFAULT_OPEN_FILES = ["README.md", "skills/frontend.json"]
const DEFAULT_ACTIVE_FILE = "skills/frontend.json"
const DEFAULT_EXPANDED_FOLDERS = ["skills"]
const KNOWN_FOLDERS = new Set(
  WORKSPACE_TREE.folders.map((folder) => folder.path)
)

function clampPanelSize(panel: EditorPanel, value: unknown): number {
  const { min, max, default: fallback } = EDITOR_PANEL_LIMITS[panel]
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100))
}

/** Creates the default editor session with README and highlighted frontend JSON open. */
export function createInitialEditorSession(): EditorSession {
  return {
    openFiles: [...DEFAULT_OPEN_FILES],
    activeFileId: DEFAULT_ACTIVE_FILE,
    expandedFolders: [...DEFAULT_EXPANDED_FOLDERS],
    terminalOpen: false,
    explorerSize: EDITOR_PANEL_LIMITS.explorer.default,
    terminalSize: EDITOR_PANEL_LIMITS.terminal.default,
  }
}

/** Drops stale/duplicate persisted paths and sanitizes panel state and sizes. */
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
  const terminalOpen = session.terminalOpen === true
  const explorerSize = clampPanelSize("explorer", session.explorerSize)
  const terminalSize = clampPanelSize("terminal", session.terminalSize)

  if (
    openFiles.length === session.openFiles.length &&
    activeFileId === session.activeFileId &&
    expandedFolders.length === session.expandedFolders.length &&
    terminalOpen === session.terminalOpen &&
    explorerSize === session.explorerSize &&
    terminalSize === session.terminalSize
  ) {
    return session
  }

  return {
    openFiles,
    activeFileId,
    expandedFolders,
    terminalOpen,
    explorerSize,
    terminalSize,
  }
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

/** Opens or closes the embedded Code terminal panel. */
export function setEditorTerminalOpen(
  session: EditorSession,
  open: boolean
): EditorSession {
  if (session.terminalOpen === open) return session
  return { ...session, terminalOpen: open }
}

/** Updates a persisted Code panel size, clamped to its allowed percentage range. */
export function resizeEditorPanel(
  session: EditorSession,
  panel: EditorPanel,
  size: number
): EditorSession {
  if (panel === "explorer") {
    const explorerSize = clampPanelSize(panel, size)
    if (session.explorerSize === explorerSize) return session
    return { ...session, explorerSize }
  }
  const terminalSize = clampPanelSize(panel, size)
  if (session.terminalSize === terminalSize) return session
  return { ...session, terminalSize }
}
