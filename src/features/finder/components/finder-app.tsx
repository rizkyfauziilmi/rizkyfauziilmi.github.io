import * as React from "react"
import { LockKeyhole } from "lucide-react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SidebarProvider } from "@/components/ui/sidebar"
import { FinderContent } from "@/features/finder/components/finder-content"
import { FinderSidebar } from "@/features/finder/components/finder-sidebar"
import { FinderToolbar } from "@/features/finder/components/finder-toolbar"
import {
  findNode,
  HOME_PATH,
  readdir,
  searchPaths,
} from "@/lib/filesystem/filesystem"
import { TRASH_PATH } from "@/lib/filesystem/path"
import type { FsNode } from "@/lib/filesystem/types"
import { useFinderStore, type FinderSession } from "@/store/finder"
import { useWindowStore } from "@/store/windows"

const FALLBACK_SESSION: FinderSession = {
  path: HOME_PATH,
  history: [HOME_PATH],
  historyIndex: 0,
  selection: null,
  viewMode: "grid",
}

type FinderAppProps = {
  windowId: string
}

/** Read-only file browser with per-window persisted location, history, selection, and view. */
export function FinderApp({ windowId }: FinderAppProps) {
  const session =
    useFinderStore((state) => state.sessions[windowId]) ?? FALLBACK_SESSION
  const navigate = useFinderStore((state) => state.navigate)
  const back = useFinderStore((state) => state.back)
  const forward = useFinderStore((state) => state.forward)
  const up = useFinderStore((state) => state.up)
  const setSelection = useFinderStore((state) => state.setSelection)
  const setViewMode = useFinderStore((state) => state.setViewMode)
  const openFileWindow = useWindowStore((state) => state.openFileWindow)

  const locationInputRef = React.useRef<HTMLInputElement>(null)
  const [draftState, setDraftState] = React.useState<{
    path: string
    value: string
  } | null>(null)
  const [errorState, setErrorState] = React.useState<{
    path: string
    message: string
  } | null>(null)
  const [warning, setWarning] = React.useState<string | null>(null)

  const draft =
    draftState?.path === session.path ? draftState.value : session.path
  const error = errorState?.path === session.path ? errorState.message : null
  const setDraft = (value: string) =>
    setDraftState({ path: session.path, value })
  const setError = (message: string | null) =>
    setErrorState(message ? { path: session.path, message } : null)
  const clearTransientState = () => {
    setDraftState(null)
    setError(null)
  }

  React.useEffect(() => {
    useFinderStore.getState().ensureSession(windowId)
  }, [windowId])

  const nodes = React.useMemo(() => readdir(session.path), [session.path])
  const isTrash = session.path === TRASH_PATH
  const suggestions = React.useMemo(() => searchPaths(draft), [draft])

  const navigateTo = (target: string) => {
    setError(null)
    setDraft(target)
    navigate(windowId, target)
  }

  const openNode = (node: FsNode) => {
    if (node.kind === "directory") {
      navigateTo(node.path)
    } else {
      openFileWindow(node.path)
    }
  }

  const submitLocation = (raw: string) => {
    const value = raw.trim()
    let node: FsNode | null
    try {
      node = value ? findNode(value, session.path) : null
    } catch {
      node = null
    }
    if (!node) {
      setError(value ? `Path not found: ${value}` : "Enter a path to open.")
      return
    }
    setError(null)
    if (node.kind === "directory") {
      setDraft(node.path)
      navigate(windowId, node.path)
    } else {
      setDraft(session.path)
      openFileWindow(node.path)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "l") {
      event.preventDefault()
      locationInputRef.current?.focus()
      locationInputRef.current?.select()
    }
  }

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "188px" } as React.CSSProperties}
      className="@container/finder flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground"
      onKeyDown={handleKeyDown}
    >
      <FinderSidebar path={session.path} onNavigate={navigateTo} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <FinderToolbar
          draft={draft}
          error={error}
          canBack={session.historyIndex > 0}
          canForward={session.historyIndex < session.history.length - 1}
          canUp={session.path !== "/"}
          suggestions={suggestions}
          viewMode={session.viewMode}
          inputRef={locationInputRef}
          onDraftChange={setDraft}
          onSubmit={submitLocation}
          onSelectSuggestion={submitLocation}
          onBack={() => {
            clearTransientState()
            back(windowId)
          }}
          onForward={() => {
            clearTransientState()
            forward(windowId)
          }}
          onUp={() => {
            clearTransientState()
            up(windowId)
          }}
          onViewModeChange={(mode) => setViewMode(windowId, mode)}
          onWrite={setWarning}
          showWriteActions={!isTrash}
        />

        <FinderContent
          nodes={nodes}
          selected={session.selection}
          layout={session.viewMode}
          onSelect={(path) => setSelection(windowId, path)}
          onOpen={openNode}
          onWrite={setWarning}
          isTrash={isTrash}
        />
      </div>

      {warning && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setWarning(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogMedia>
                <LockKeyhole aria-hidden="true" />
              </AlertDialogMedia>
              <AlertDialogTitle>Read-only file system</AlertDialogTitle>
              <AlertDialogDescription>
                Finder can browse and open files, but this workspace is
                read-only, so “{warning}” is unavailable.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Close</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </SidebarProvider>
  )
}
