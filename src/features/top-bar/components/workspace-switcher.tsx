import * as React from "react"

import { Button } from "@/components/ui/button"

const WORKSPACES = [1, 2, 3, 4, 5]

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
            aria-label={`Workspace ${workspace}`}
            aria-pressed={active}
            onClick={() => setActiveWorkspace(workspace)}
            className="size-6 rounded-full text-[10px] font-semibold"
          >
            {workspace}
          </Button>
        )
      })}
    </div>
  )
}
