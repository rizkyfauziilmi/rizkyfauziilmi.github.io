import {
  buildMailtoUrl,
  CONTACT_EMAIL,
  contactFormSchema,
  EMPTY_CONTACT_FORM,
} from "@/features/mail/lib/contact"

describe("contact form schema", () => {
  it("requires every field with field-level messages", () => {
    const result = contactFormSchema.safeParse(EMPTY_CONTACT_FORM)

    expect(result.success).toBe(false)
    expect(result.error?.issues).toMatchObject([
      { path: ["name"], message: "Please enter your name." },
      { path: ["email"], message: "Please enter your email address." },
      { path: ["subject"], message: "Please add a subject." },
      { path: ["message"], message: "Please write a message." },
    ])
  })

  it("rejects malformed email addresses", () => {
    const result = contactFormSchema.safeParse({
      name: "Rizky",
      email: "not-an-email",
      subject: "Hello",
      message: "A short message",
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues).toMatchObject([
      {
        path: ["email"],
        message: "Please enter a valid email address.",
      },
    ])
  })

  it("accepts valid values and trims surrounding whitespace", () => {
    expect(
      contactFormSchema.parse({
        name: "  Rizky Fauzi Ilmi ",
        email: " rizky@example.com ",
        subject: " Project inquiry ",
        message: " Hello there! ",
      })
    ).toEqual({
      name: "Rizky Fauzi Ilmi",
      email: "rizky@example.com",
      subject: "Project inquiry",
      message: "Hello there!",
    })
  })
})

describe("contact mailto link", () => {
  it("encodes the subject and body for the contact address", () => {
    const url = buildMailtoUrl({
      name: " Rizky ",
      email: " rizky@example.com ",
      subject: " Project & inquiry ",
      message: " Hello there! ",
    })

    expect(url).toBe(
      `mailto:${CONTACT_EMAIL}?subject=Project%20%26%20inquiry&body=Hello%20there%21%0A%0A%E2%80%94%20Rizky%20%28rizky%40example.com%29`
    )
    const [subjectPart, bodyPart] = url
      .slice(`mailto:${CONTACT_EMAIL}?`.length)
      .split("&body=")

    expect(decodeURIComponent(subjectPart.replace("subject=", ""))).toBe(
      "Project & inquiry"
    )
    expect(decodeURIComponent(bodyPart)).toBe(
      "Hello there!\n\n— Rizky (rizky@example.com)"
    )
  })
})
