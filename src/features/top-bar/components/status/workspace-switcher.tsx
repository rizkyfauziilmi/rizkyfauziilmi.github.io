import * as React from "react"

import { Button } from "@/components/ui/button"

const WORKSPACES = [1, 2, 3, 4, 5]

/** Decorative workspace indicator buttons; selection is local UI state. */
export function WorkspaceSwitcher() {
  const [activeWorkspace, setActiveWorkspace] = React.useState(1)

  return (
    <div className="flex items-center gap-1.5">
      {WORKSPACES.map((workspace) => {
        const active = workspace === activeWorkspace
        return (
          <Button
            key={workspace}
            variant="workspace"
            size="icon-xs"
            shape="circle"
            aria-label={`Workspace ${workspace}`}
            aria-pressed={active}
            onClick={() => setActiveWorkspace(workspace)}
          >
            {workspace}
          </Button>
        )
      })}
    </div>
  )
}
