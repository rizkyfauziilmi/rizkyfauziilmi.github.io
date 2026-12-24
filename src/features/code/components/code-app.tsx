import * as React from "react"

import { CodeWorkspace } from "@/features/code/components/code-workspace"
import {
  createInitialEditorSession,
  normalizeEditorSession,
  type EditorPanel,
} from "@/lib/code/session"
import { useEditorStore } from "@/store/editor"

type CodeAppProps = {
  windowId: string
  focused?: boolean
}

/** Code window: connects the persisted editor session to the workspace UI. */
export function CodeApp({ windowId, focused = false }: CodeAppProps) {
  const session = useEditorStore((state) => state.sessions[windowId])
  const openFile = useEditorStore((state) => state.openFile)
  const closeFile = useEditorStore((state) => state.closeFile)
  const selectFile = useEditorStore((state) => state.selectFile)
  const toggleFolder = useEditorStore((state) => state.toggleFolder)
  const setTerminalOpen = useEditorStore((state) => state.setTerminalOpen)
  const setPanelSize = useEditorStore((state) => state.setPanelSize)

  React.useEffect(() => {
    useEditorStore.getState().ensureSession(windowId)
  }, [windowId])

  // The first client render can precede the effect for old persisted windows.
  const activeSession = session
    ? normalizeEditorSession(session)
    : createInitialEditorSession()

  const handleTerminalOpenChange = React.useCallback(
    (open: boolean) => setTerminalOpen(windowId, open),
    [setTerminalOpen, windowId]
  )

  const handlePanelSizeChange = React.useCallback(
    (panel: EditorPanel, size: number) => setPanelSize(windowId, panel, size),
    [setPanelSize, windowId]
  )

  return (
    <CodeWorkspace
      windowId={windowId}
      focused={focused}
      session={activeSession}
      onOpenFile={(path) => openFile(windowId, path)}
      onCloseFile={(path) => closeFile(windowId, path)}
      onSelectFile={(path) => selectFile(windowId, path)}
      onToggleFolder={(folder) => toggleFolder(windowId, folder)}
      onTerminalOpenChange={handleTerminalOpenChange}
      onPanelSizeChange={handlePanelSizeChange}
    />
  )
}
