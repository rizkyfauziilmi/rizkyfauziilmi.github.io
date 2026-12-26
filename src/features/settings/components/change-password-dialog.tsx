import * as React from "react"
import { CircleAlert, Eye, EyeOff } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { AuthError } from "@/lib/session/auth"
import { changePasswordSchema } from "@/lib/session/password"
import { useAuthStore } from "@/store/auth"

type PasswordErrors = {
  oldPassword?: string
  newPassword?: string
}

type ChangePasswordDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onChanged: () => void
}

function getFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>
): PasswordErrors {
  const errors: PasswordErrors = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (field === "oldPassword" && !errors.oldPassword) {
      errors.oldPassword = issue.message
    }
    if (field === "newPassword" && !errors.newPassword) {
      errors.newPassword = issue.message
    }
  }
  return errors
}

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof Error && caught.message ? caught.message : fallback
}

/**
 * Dialog for changing the password: verifies the old password inside the auth
 * store action before saving the new hash.
 */
export function ChangePasswordDialog({
  open,
  onOpenChange,
  onChanged,
}: ChangePasswordDialogProps) {
  const changePassword = useAuthStore((state) => state.changePassword)
  const [oldPassword, setOldPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [showOld, setShowOld] = React.useState(false)
  const [showNew, setShowNew] = React.useState(false)
  const [errors, setErrors] = React.useState<PasswordErrors>({})
  const [generalError, setGeneralError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const mountedRef = React.useRef(true)
  const pendingRef = React.useRef(false)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const resetFields = () => {
    setOldPassword("")
    setNewPassword("")
    setShowOld(false)
    setShowNew(false)
    setErrors({})
    setGeneralError(null)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (pendingRef.current) {
      return
    }
    if (!nextOpen) resetFields()
    onOpenChange(nextOpen)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pendingRef.current) return
    setGeneralError(null)
    const parsed = changePasswordSchema.safeParse({
      oldPassword,
      newPassword,
    })
    if (!parsed.success) {
      setErrors(getFieldErrors(parsed.error.issues))
      return
    }
    setErrors({})
    pendingRef.current = true
    setSubmitting(true)

    try {
      await changePassword(parsed.data.oldPassword, parsed.data.newPassword)
      if (!mountedRef.current) return
      resetFields()
      onChanged()
      onOpenChange(false)
    } catch (caught: unknown) {
      if (!mountedRef.current) return
      if (caught instanceof AuthError && caught.code === "invalid-password") {
        setErrors({ oldPassword: caught.message })
      } else {
        setGeneralError(
          errorMessage(caught, "Could not update the password. Try again.")
        )
      }
    } finally {
      pendingRef.current = false
      if (mountedRef.current) setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Enter your old password and choose a new password.
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-4"
        >
          <FieldGroup className="gap-3">
            <Field data-invalid={errors.oldPassword ? true : undefined}>
              <FieldLabel htmlFor="change-old-password">
                Old password
              </FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="change-old-password"
                  type={showOld ? "text" : "password"}
                  value={oldPassword}
                  onChange={(event) => {
                    setOldPassword(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      oldPassword: undefined,
                    }))
                    setGeneralError(null)
                  }}
                  placeholder="Enter your old password"
                  autoComplete="current-password"
                  autoFocus
                  disabled={submitting}
                  aria-invalid={errors.oldPassword ? true : undefined}
                  aria-describedby={
                    errors.oldPassword ? "change-old-password-error" : undefined
                  }
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-sm"
                    disabled={submitting}
                    aria-label={
                      showOld ? "Hide old password" : "Show old password"
                    }
                    onClick={() => setShowOld((visible) => !visible)}
                  >
                    {showOld ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {errors.oldPassword ? (
                <FieldError id="change-old-password-error">
                  {errors.oldPassword}
                </FieldError>
              ) : null}
            </Field>

            <Field data-invalid={errors.newPassword ? true : undefined}>
              <FieldLabel htmlFor="change-new-password">
                New password
              </FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="change-new-password"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      newPassword: undefined,
                    }))
                    setGeneralError(null)
                  }}
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                  disabled={submitting}
                  aria-invalid={errors.newPassword ? true : undefined}
                  aria-describedby={
                    errors.newPassword ? "change-new-password-error" : undefined
                  }
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-sm"
                    disabled={submitting}
                    aria-label={
                      showNew ? "Hide new password" : "Show new password"
                    }
                    onClick={() => setShowNew((visible) => !visible)}
                  >
                    {showNew ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {errors.newPassword ? (
                <FieldError id="change-new-password-error">
                  {errors.newPassword}
                </FieldError>
              ) : null}
            </Field>
          </FieldGroup>

          {generalError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>Password not updated</AlertTitle>
              <AlertDescription>{generalError}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="outline" />}
              disabled={submitting}
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting}
              aria-busy={submitting || undefined}
            >
              {submitting ? "Updating…" : "Update password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
