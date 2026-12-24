import { Power } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"

/** Full-screen status shown while the site attempts to close the tab. */
export function ShutdownScreen() {
  return (
    <div
      role="status"
      aria-label="Shutting down"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background text-foreground"
    >
      <Empty className="h-full justify-center border-0 bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="size-10 rounded-full">
            <Power aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle className="flex items-center gap-2 text-base font-medium">
            <Spinner aria-hidden="true" className="size-4" />
            Shutting down…
          </EmptyTitle>
          <EmptyDescription>
            Closing the session and powering off.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
