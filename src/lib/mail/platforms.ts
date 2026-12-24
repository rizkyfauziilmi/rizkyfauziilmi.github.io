/** Identifier for a sender platform in the simulated mail inbox. */
export type MailPlatformId = "github" | "linkedin" | "instagram"

/** Sender metadata rendered in the inbox, reader, and contact links. */
export type MailPlatform = {
  id: MailPlatformId
  name: string
  account: string
  senderEmail: string
  /** Public profile destination linked from account cards and contact buttons. */
  profileUrl: string
}

/** Platform catalog shared by the inbox, account card, and contact view. */
export const MAIL_PLATFORMS: Record<MailPlatformId, MailPlatform> = {
  github: {
    id: "github",
    name: "GitHub",
    account: "rizkyfauziilmi",
    senderEmail: "noreply@github.com",
    profileUrl: "https://github.com/rizkyfauziilmi",
  },
  linkedin: {
    id: "linkedin",
    name: "LinkedIn",
    account: "Rizky Fauzi Ilmi",
    senderEmail: "messages-noreply@linkedin.com",
    profileUrl: "https://www.linkedin.com/in/rizkyfauziilmi",
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    account: "rizkyfauziilmi",
    senderEmail: "no-reply@mail.instagram.com",
    profileUrl: "https://www.instagram.com/rizkyfauziilmi",
  },
}

/** Ordered platform catalog for navigation and menus. */
export const MAIL_PLATFORM_LIST = Object.values(MAIL_PLATFORMS)

/** WhatsApp contact number in international format without symbols. */
export const WHATSAPP_NUMBER = "6289627030604"

/** Click-to-chat URL for the WhatsApp contact number. */
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`

/** Identifier for a social or contact destination shown in the contact view. */
export type ContactPlatformId = MailPlatformId | "whatsapp"

/** Link metadata rendered as a contact button. */
export type ContactPlatform = {
  id: ContactPlatformId
  name: string
  profileUrl: string
}

/** Ordered contact links: GitHub, LinkedIn, Instagram, and WhatsApp. */
export const CONTACT_PLATFORM_LIST: ContactPlatform[] = [
  ...MAIL_PLATFORM_LIST.map(({ id, name, profileUrl }) => ({
    id,
    name,
    profileUrl,
  })),
  {
    id: "whatsapp",
    name: "WhatsApp",
    profileUrl: WHATSAPP_URL,
  },
]
