import * as React from "react"

import { Button } from "@/components/ui/button"
import { ChangePasswordDialog } from "@/features/settings/components/change-password-dialog"
import { SettingsSection } from "@/features/settings/components/settings-section"

/** Settings card that opens the change-password dialog. */
export function PasswordSettings() {
  const [open, setOpen] = React.useState(false)
  const [updated, setUpdated] = React.useState(false)

  return (
    <>
      <SettingsSection
        id="password"
        title="Password"
        description="Change the password used to unlock the desktop."
      >
        <p className="text-xs text-muted-foreground">
          Your old password is required to set a new one. Fingerprint unlock
          stays enrolled if you use it.
        </p>
        {updated ? (
          <p role="status" className="text-xs text-muted-foreground">
            Password updated
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => {
            setUpdated(false)
            setOpen(true)
          }}
        >
          Change password
        </Button>
      </SettingsSection>
      <ChangePasswordDialog
        open={open}
        onOpenChange={setOpen}
        onChanged={() => setUpdated(true)}
      />
    </>
  )
}
