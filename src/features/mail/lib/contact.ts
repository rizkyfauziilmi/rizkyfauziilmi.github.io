import { z } from "zod"

/** Contact form schema with trimmed, required fields and field-level messages. */
export const contactFormSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .pipe(z.email("Please enter a valid email address.")),
  subject: z.string().trim().min(1, "Please add a subject."),
  message: z.string().trim().min(1, "Please write a message."),
})

/** Contact form fields shown in the mail contact view. */
export type ContactFormValues = z.infer<typeof contactFormSchema>

/** Destination address for the contact form and email shortcuts. */
export const CONTACT_EMAIL = "rizkyfauziilmi@gmail.com"

/** Initial empty contact form values. */
export const EMPTY_CONTACT_FORM: ContactFormValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
}

/** Builds a `mailto:` link with the trimmed contact form content prefilled. */
export function buildMailtoUrl(values: ContactFormValues) {
  const params = new URLSearchParams({
    subject: values.subject.trim(),
    body: `${values.message.trim()}\n\n— ${values.name.trim()} (${values.email.trim()})`,
  })
  // RFC 6068 mailto URLs encode spaces as %20 rather than form + signs.
  return `mailto:${CONTACT_EMAIL}?${params.toString().replaceAll("+", "%20")}`
}
