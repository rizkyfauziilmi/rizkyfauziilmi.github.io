import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { SendHorizontal, WifiOff } from "lucide-react"
import { Controller, useForm } from "react-hook-form"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  buildMailtoUrl,
  contactFormSchema,
  EMPTY_CONTACT_FORM,
  type ContactFormValues,
} from "@/features/mail/lib/contact"
import { useWifiConnected } from "@/hooks/use-wifi-connected"

/** Contact form that validates fields and hands off a prefilled mailto draft. */
export function ContactForm() {
  const [submitted, setSubmitted] = React.useState(false)
  const offline = !useWifiConnected()
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: EMPTY_CONTACT_FORM,
  })

  const markEdited = () => setSubmitted(false)

  const onSubmit = (values: ContactFormValues) => {
    if (offline) return
    setSubmitted(true)
    window.location.assign(buildMailtoUrl(values))
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      {offline && (
        <Alert className="border-rose/25 bg-rose/5 px-2.5 py-2">
          <WifiOff aria-hidden="true" className="text-rose" />
          <AlertTitle className="text-xs">Offline mode</AlertTitle>
          <AlertDescription className="text-[11px]">
            Connect to Wi-Fi to send a message.
          </AlertDescription>
        </Alert>
      )}
      <FieldGroup className="gap-4">
        <div className="grid gap-4 @md/field-group:grid-cols-2">
          <Controller
            name="name"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  autoComplete="name"
                  placeholder="Your name"
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.invalid ? `${field.name}-error` : undefined
                  }
                  onChange={(event) => {
                    field.onChange(event)
                    markEdited()
                  }}
                />
                {fieldState.invalid && (
                  <FieldError
                    id={`${field.name}-error`}
                    errors={[fieldState.error]}
                  />
                )}
              </Field>
            )}
          />

          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.invalid ? `${field.name}-error` : undefined
                  }
                  onChange={(event) => {
                    field.onChange(event)
                    markEdited()
                  }}
                />
                {fieldState.invalid && (
                  <FieldError
                    id={`${field.name}-error`}
                    errors={[fieldState.error]}
                  />
                )}
              </Field>
            )}
          />
        </div>

        <Controller
          name="subject"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Subject</FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder="What would you like to talk about?"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? `${field.name}-error` : undefined
                }
                onChange={(event) => {
                  field.onChange(event)
                  markEdited()
                }}
              />
              {fieldState.invalid && (
                <FieldError
                  id={`${field.name}-error`}
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />

        <Controller
          name="message"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Message</FieldLabel>
              <Textarea
                {...field}
                id={field.name}
                rows={4}
                placeholder="Tell me a little about your project or idea..."
                className="min-h-24"
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? `${field.name}-error` : undefined
                }
                onChange={(event) => {
                  field.onChange(event)
                  markEdited()
                }}
              />
              {fieldState.invalid && (
                <FieldError
                  id={`${field.name}-error`}
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />

        <div className="flex flex-col gap-2 @md/field-group:flex-row @md/field-group:items-center @md/field-group:justify-between">
          <FieldDescription
            aria-live="polite"
            className="text-xs last:mt-0 nth-last-2:mt-0"
          >
            {submitted
              ? "Opening your email app with the message prefilled..."
              : "Opens your default email app with the message prefilled."}
          </FieldDescription>
          <Button
            type="submit"
            disabled={offline}
            title={offline ? "Connect to Wi-Fi to send a message" : undefined}
            className="w-full @md/field-group:w-auto"
          >
            Send message
            <SendHorizontal aria-hidden="true" />
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
