import * as React from "react"

import { Button } from "@/components/ui/button"
import { ResetSystemDialog } from "@/features/settings/components/reset-system-dialog"
import { SettingsSection } from "@/features/settings/components/settings-section"

/** Destructive section that opens the site-wide reset confirmation dialog. */
export function ResetSystemSettings() {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <SettingsSection
        id="reset"
        title="Reset"
        description="Erase all data stored by this site and start over."
      >
        <p className="text-xs text-muted-foreground">
          This permanently removes settings, uploaded wallpapers, app data,
          windows, and session state, then returns the desktop to its
          first-visit state.
        </p>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="w-fit"
          onClick={() => setOpen(true)}
        >
          Reset all data
        </Button>
      </SettingsSection>
      <ResetSystemDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
