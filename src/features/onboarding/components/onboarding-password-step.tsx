import * as React from "react"
import { Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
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
import {
  onboardingPasswordSchema,
  MIN_PASSWORD_LENGTH,
} from "@/lib/session/password"

type PasswordErrors = {
  password?: string
  confirmPassword?: string
}

type OnboardingPasswordStepProps = {
  password: string
  confirmPassword: string
  onPasswordChange: (value: string) => void
  onConfirmPasswordChange: (value: string) => void
  onNext: () => void
}

function getFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>
): PasswordErrors {
  const errors: PasswordErrors = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (field === "password" && !errors.password) {
      errors.password = issue.message
    }
    if (field === "confirmPassword" && !errors.confirmPassword) {
      errors.confirmPassword = issue.message
    }
  }
  return errors
}

/** First onboarding step that creates and confirms the lock-screen password. */
export function OnboardingPasswordStep({
  password,
  confirmPassword,
  onPasswordChange,
  onConfirmPasswordChange,
  onNext,
}: OnboardingPasswordStepProps) {
  const [errors, setErrors] = React.useState<PasswordErrors>({})
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmation, setShowConfirmation] = React.useState(false)

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = onboardingPasswordSchema.safeParse({
      password,
      confirmPassword,
    })
    if (!parsed.success) {
      setErrors(getFieldErrors(parsed.error.issues))
      return
    }
    setErrors({})
    onNext()
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup className="gap-3">
        <Field data-invalid={errors.password ? true : undefined}>
          <FieldLabel htmlFor="onboarding-password">New password</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="onboarding-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => {
                onPasswordChange(event.target.value)
                setErrors((current) => ({ ...current, password: undefined }))
              }}
              placeholder="Create a password"
              autoComplete="new-password"
              autoFocus
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? "onboarding-password-error" : undefined
              }
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-sm"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {errors.password ? (
            <FieldError id="onboarding-password-error">
              {errors.password}
            </FieldError>
          ) : null}
          <FieldDescription>
            Use at least {MIN_PASSWORD_LENGTH} characters.
          </FieldDescription>
        </Field>

        <Field data-invalid={errors.confirmPassword ? true : undefined}>
          <FieldLabel htmlFor="onboarding-confirm-password">
            Confirm password
          </FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="onboarding-confirm-password"
              type={showConfirmation ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => {
                onConfirmPasswordChange(event.target.value)
                setErrors((current) => ({
                  ...current,
                  confirmPassword: undefined,
                }))
              }}
              placeholder="Repeat your password"
              autoComplete="new-password"
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={
                errors.confirmPassword
                  ? "onboarding-confirm-password-error"
                  : undefined
              }
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-sm"
                aria-label={
                  showConfirmation
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                onClick={() => setShowConfirmation((visible) => !visible)}
              >
                {showConfirmation ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {errors.confirmPassword ? (
            <FieldError id="onboarding-confirm-password-error">
              {errors.confirmPassword}
            </FieldError>
          ) : null}
        </Field>
      </FieldGroup>

      <div className="flex justify-end">
        <Button type="submit">Next</Button>
      </div>
    </form>
  )
}
