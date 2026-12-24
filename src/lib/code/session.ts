import { isWorkspaceFile, WORKSPACE_TREE } from "@/lib/code/workspace"

/** Resizable panels in the Code workspace whose sizes are persisted per window. */
export type EditorPanel = "explorer" | "terminal"

/** Orientation of the split terminal pane group. */
export type EditorTerminalSplit = "horizontal" | "vertical"

/** Persisted terminal pane percentages per terminal id for each split orientation. */
export type EditorTerminalSplitSizes = Record<
  EditorTerminalSplit,
  Record<string, number>
>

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
  /** Terminal pane ids open in this window, in tab/pane order. */
  terminals: string[]
  activeTerminalId: string | null
  /** Next numeric suffix for newly created terminal panes. */
  nextTerminalNumber: number
  /** Non-null when open terminals are shown simultaneously in a split group. */
  terminalSplit: EditorTerminalSplit | null
  /** Persisted pane sizes for each split orientation, keyed by terminal id. */
  terminalSplitSizes: EditorTerminalSplitSizes
  /** Explorer width as a percentage of the Code content area. */
  explorerSize: number
  /** Terminal height as a percentage of the editor/terminal split. */
  terminalSize: number
}

const DEFAULT_OPEN_FILES = ["README.md", "skills/frontend.json"]
const DEFAULT_ACTIVE_FILE = "skills/frontend.json"
const DEFAULT_EXPANDED_FOLDERS = ["skills"]
const DEFAULT_TERMINAL_ID = "terminal-1"
const TERMINAL_ID_PATTERN = /^terminal-[1-9]\d*$/
const KNOWN_FOLDERS = new Set(
  WORKSPACE_TREE.folders.map((folder) => folder.path)
)

function clampPanelSize(panel: EditorPanel, value: unknown): number {
  const { min, max, default: fallback } = EDITOR_PANEL_LIMITS[panel]
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100))
}

function terminalIdForNumber(number: number) {
  return `terminal-${number}`
}

function isTerminalSplit(value: unknown): value is EditorTerminalSplit {
  return value === "horizontal" || value === "vertical"
}

function sameStringList(left: string[], right: string[]) {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  )
}

function sanitizeSplitSizeMap(
  value: unknown,
  allowedTerminals: Set<string>
): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const result: Record<string, number> = {}
  for (const [terminalId, size] of Object.entries(
    value as Record<string, unknown>
  )) {
    if (!allowedTerminals.has(terminalId)) continue
    if (typeof size !== "number" || !Number.isFinite(size)) continue
    result[terminalId] = Math.min(99, Math.max(1, Math.round(size * 100) / 100))
  }
  return result
}

function normalizeTerminalSplitSizes(
  value: unknown,
  allowedTerminals: Set<string>
): EditorTerminalSplitSizes {
  const source =
    value && typeof value === "object"
      ? (value as Partial<Record<EditorTerminalSplit, unknown>>)
      : {}
  return {
    horizontal: sanitizeSplitSizeMap(source.horizontal, allowedTerminals),
    vertical: sanitizeSplitSizeMap(source.vertical, allowedTerminals),
  }
}

function sameSplitSizeMap(
  left: Record<string, number> | undefined,
  right: Record<string, number> | undefined
): boolean {
  if (!left || !right) return false
  const keys = Object.keys(left)
  if (keys.length !== Object.keys(right).length) return false
  return keys.every((key) => key in right && left[key] === right[key])
}

function sameTerminalSplitSizes(
  left: EditorTerminalSplitSizes | undefined,
  right: EditorTerminalSplitSizes | undefined
): boolean {
  if (!left || !right) return false
  return (
    sameSplitSizeMap(left.horizontal, right.horizontal) &&
    sameSplitSizeMap(left.vertical, right.vertical)
  )
}

function removeTerminalFromSplitSizes(
  splitSizes: EditorTerminalSplitSizes,
  terminalId: string
): EditorTerminalSplitSizes {
  if (
    !(terminalId in splitSizes.horizontal) &&
    !(terminalId in splitSizes.vertical)
  ) {
    return splitSizes
  }
  const remove = (sizes: Record<string, number>) => {
    if (!(terminalId in sizes)) return sizes
    const next = { ...sizes }
    delete next[terminalId]
    return next
  }
  return {
    horizontal: remove(splitSizes.horizontal),
    vertical: remove(splitSizes.vertical),
  }
}

/**
 * Maps a Code terminal pane to the shared terminal store session key. The
 * primary pane keeps the legacy window-id key so existing transcripts survive
 * upgrades; extra panes use a window-scoped suffix.
 */
export function codeTerminalSessionId(
  windowId: string,
  terminalId: string
): string {
  return terminalId === DEFAULT_TERMINAL_ID
    ? windowId
    : `${windowId}:${terminalId}`
}

/** Human-readable tab/pane label for a persisted terminal id. */
export function getEditorTerminalLabel(terminalId: string): string {
  const match = /^terminal-(\d+)$/.exec(terminalId)
  return match ? `Terminal ${match[1]}` : terminalId
}

/** Creates the default editor session with README and highlighted frontend JSON open. */
export function createInitialEditorSession(): EditorSession {
  return {
    openFiles: [...DEFAULT_OPEN_FILES],
    activeFileId: DEFAULT_ACTIVE_FILE,
    expandedFolders: [...DEFAULT_EXPANDED_FOLDERS],
    terminalOpen: false,
    terminals: [DEFAULT_TERMINAL_ID],
    activeTerminalId: DEFAULT_TERMINAL_ID,
    nextTerminalNumber: 2,
    terminalSplit: null,
    terminalSplitSizes: { horizontal: {}, vertical: {} },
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
  const explorerSize = clampPanelSize("explorer", session.explorerSize)
  const terminalSize = clampPanelSize("terminal", session.terminalSize)

  const hasTerminalList = Array.isArray(session.terminals)
  let terminals = hasTerminalList
    ? [
        ...new Set(
          session.terminals.filter(
            (id): id is string =>
              typeof id === "string" && TERMINAL_ID_PATTERN.test(id)
          )
        ),
      ]
    : [DEFAULT_TERMINAL_ID]
  const maxTerminalNumber = terminals.reduce((max, id) => {
    const number = Number(id.slice("terminal-".length))
    return Math.max(max, number)
  }, 0)
  let nextTerminalNumber = Math.max(
    Number.isInteger(session.nextTerminalNumber) &&
      session.nextTerminalNumber > 0
      ? session.nextTerminalNumber
      : 1,
    maxTerminalNumber + 1
  )
  let terminalOpen = session.terminalOpen === true

  if (terminals.length === 0 && terminalOpen) {
    terminals = [terminalIdForNumber(nextTerminalNumber)]
    nextTerminalNumber += 1
  }
  const activeTerminalId =
    session.activeTerminalId && terminals.includes(session.activeTerminalId)
      ? session.activeTerminalId
      : (terminals[0] ?? null)
  const terminalSplit =
    isTerminalSplit(session.terminalSplit) && terminals.length >= 2
      ? session.terminalSplit
      : null
  if (terminals.length === 0) terminalOpen = false
  const terminalSplitSizes = normalizeTerminalSplitSizes(
    session.terminalSplitSizes,
    new Set(terminals)
  )

  if (
    openFiles.length === session.openFiles.length &&
    activeFileId === session.activeFileId &&
    expandedFolders.length === session.expandedFolders.length &&
    terminalOpen === session.terminalOpen &&
    hasTerminalList &&
    sameStringList(terminals, session.terminals) &&
    activeTerminalId === session.activeTerminalId &&
    nextTerminalNumber === session.nextTerminalNumber &&
    terminalSplit === session.terminalSplit &&
    sameTerminalSplitSizes(terminalSplitSizes, session.terminalSplitSizes) &&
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
    terminals,
    activeTerminalId,
    nextTerminalNumber,
    terminalSplit,
    terminalSplitSizes,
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

function appendEditorTerminal(session: EditorSession): EditorSession {
  const id = terminalIdForNumber(session.nextTerminalNumber)
  return {
    ...session,
    terminals: [...session.terminals, id],
    activeTerminalId: id,
    nextTerminalNumber: session.nextTerminalNumber + 1,
  }
}

/** Opens or closes the embedded Code terminal panel. */
export function setEditorTerminalOpen(
  session: EditorSession,
  open: boolean
): EditorSession {
  if (!open) {
    if (!session.terminalOpen) return session
    return { ...session, terminalOpen: false }
  }
  const next =
    session.terminals.length === 0 ? appendEditorTerminal(session) : session
  if (next.terminalOpen) return next
  return { ...next, terminalOpen: true }
}

/** Opens a new terminal pane and focuses it. */
export function addEditorTerminal(session: EditorSession): EditorSession {
  const next = appendEditorTerminal(session)
  if (next.terminalOpen) return next
  return { ...next, terminalOpen: true }
}

/** Focuses one of the open terminal panes. */
export function selectEditorTerminal(
  session: EditorSession,
  terminalId: string
): EditorSession {
  if (
    !session.terminals.includes(terminalId) ||
    session.activeTerminalId === terminalId
  ) {
    return session
  }
  return { ...session, activeTerminalId: terminalId }
}

/** Closes a terminal pane, closing the panel when the last one is removed. */
export function closeEditorTerminal(
  session: EditorSession,
  terminalId: string
): EditorSession {
  const index = session.terminals.indexOf(terminalId)
  if (index === -1) return session
  const terminals = session.terminals.filter((id) => id !== terminalId)
  const terminalSplitSizes = removeTerminalFromSplitSizes(
    session.terminalSplitSizes,
    terminalId
  )
  if (terminals.length === 0) {
    return {
      ...session,
      terminalOpen: false,
      terminals,
      activeTerminalId: null,
      terminalSplit: null,
      terminalSplitSizes,
    }
  }
  const activeTerminalId =
    session.activeTerminalId === terminalId
      ? (terminals[Math.min(index, terminals.length - 1)] ?? null)
      : session.activeTerminalId
  return {
    ...session,
    terminals,
    activeTerminalId,
    terminalSplit: terminals.length >= 2 ? session.terminalSplit : null,
    terminalSplitSizes,
  }
}

/**
 * Toggles the terminal split orientation. Enabling split with fewer than two
 * panes first creates and focuses a new terminal; toggling the active
 * orientation again returns to the single active terminal view.
 */
export function toggleEditorTerminalSplit(
  session: EditorSession,
  orientation: EditorTerminalSplit
): EditorSession {
  if (session.terminalSplit === orientation && session.terminals.length >= 2) {
    return { ...session, terminalSplit: null }
  }
  const next =
    session.terminals.length < 2 ? appendEditorTerminal(session) : session
  return { ...next, terminalOpen: true, terminalSplit: orientation }
}

/**
 * Resolves a complete percentage layout for the visible terminal panes.
 * Persisted sizes are preserved for known panes, newly added panes get the
 * average weight of known panes, and values are normalized to 100%.
 */
export function resolveEditorTerminalSplitLayout(
  splitSizes: EditorTerminalSplitSizes,
  orientation: EditorTerminalSplit,
  terminals: string[]
): Record<string, number> {
  if (terminals.length === 0) return {}
  const stored = splitSizes[orientation]
  const knownSizes = terminals
    .map((terminalId) => stored[terminalId])
    .filter((size): size is number => typeof size === "number" && size > 0)
  const fallbackWeight =
    knownSizes.length > 0
      ? knownSizes.reduce((sum, size) => sum + size, 0) / knownSizes.length
      : 1
  const weights = terminals.map((terminalId) => {
    const size = stored[terminalId]
    return typeof size === "number" && size > 0 ? size : fallbackWeight
  })
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  const layout: Record<string, number> = {}
  let allocated = 0
  terminals.forEach((terminalId, index) => {
    const isLast = index === terminals.length - 1
    const size = isLast
      ? Math.round((100 - allocated) * 100) / 100
      : Math.round((weights[index] / total) * 10000) / 100
    layout[terminalId] = size
    allocated += size
  })
  return layout
}

/** Persists resized terminal pane percentages for one split orientation. */
export function resizeEditorTerminalSplit(
  session: EditorSession,
  orientation: EditorTerminalSplit,
  sizes: Record<string, number>
): EditorSession {
  const nextSizes = sanitizeSplitSizeMap(sizes, new Set(session.terminals))
  const currentSizes = session.terminalSplitSizes[orientation]
  if (sameSplitSizeMap(currentSizes, nextSizes)) return session
  return {
    ...session,
    terminalSplitSizes: {
      ...session.terminalSplitSizes,
      [orientation]: nextSizes,
    },
  }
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
