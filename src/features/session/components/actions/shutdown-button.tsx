import * as React from "react"
import { Power } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ShutdownDialog } from "@/features/session/components/actions/shutdown-dialog"

/** Lock/logout screen corner button that opens the shutdown confirmation dialog. */
export function ShutdownButton() {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <Button
        type="button"
        variant="glass"
        size="icon-lg"
        aria-label="Shut down"
        title="Shut down"
        className="absolute right-6 bottom-6"
        onClick={() => setOpen(true)}
      >
        <Power />
      </Button>
      <ShutdownDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
