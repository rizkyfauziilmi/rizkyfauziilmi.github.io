import {
  countTrashedMessages,
  countUnreadMessages,
  createInitialMailState,
  filterMailMessages,
  getFolderLabel,
  normalizeMailState,
} from "@/lib/mail/mail"
import { getMailMessage, MAIL_MESSAGES } from "@/lib/mail/mail-data"
import {
  CONTACT_PLATFORM_LIST,
  MAIL_PLATFORMS,
  WHATSAPP_NUMBER,
  WHATSAPP_URL,
  type MailPlatformId,
} from "@/lib/mail/platforms"

describe("mail seed data and platforms", () => {
  it("seeds two messages per platform with unique ids", () => {
    expect(MAIL_MESSAGES).toHaveLength(6)
    const ids = MAIL_MESSAGES.map((message) => message.id)
    expect(new Set(ids).size).toBe(ids.length)

    const platformIds = Object.keys(MAIL_PLATFORMS) as MailPlatformId[]
    for (const platformId of platformIds) {
      expect(
        MAIL_MESSAGES.filter((message) => message.platformId === platformId)
      ).toHaveLength(2)
    }
  })

  it("exposes real profile links and WhatsApp contact", () => {
    expect(MAIL_PLATFORMS.github.profileUrl).toBe(
      "https://github.com/rizkyfauziilmi"
    )
    expect(MAIL_PLATFORMS.linkedin.profileUrl).toBe(
      "https://www.linkedin.com/in/rizkyfauziilmi"
    )
    expect(MAIL_PLATFORMS.instagram.profileUrl).toBe(
      "https://www.instagram.com/rizkyfauziilmi"
    )
    expect(WHATSAPP_NUMBER).toBe("6289627030604")
    expect(WHATSAPP_URL).toBe("https://wa.me/6289627030604")
    expect(CONTACT_PLATFORM_LIST.map((platform) => platform.id)).toEqual([
      "github",
      "linkedin",
      "instagram",
      "whatsapp",
    ])
    expect(CONTACT_PLATFORM_LIST.at(-1)).toEqual({
      id: "whatsapp",
      name: "WhatsApp",
      profileUrl: "https://wa.me/6289627030604",
    })
  })

  it("derives initial read, starred, and trash state from seed flags", () => {
    const state = createInitialMailState()

    expect(state.readIds).toHaveLength(3)
    expect(state.starredIds).toEqual(["github-welcome"])
    expect(state.trashedIds).toEqual([])
    expect(countUnreadMessages(MAIL_MESSAGES, state)).toBe(3)
  })

  it("resolves seeded messages by id and ignores unknown ids", () => {
    expect(getMailMessage("github-welcome")?.platformId).toBe("github")
    expect(getMailMessage("missing")).toBeNull()
    expect(getMailMessage(null)).toBeNull()
  })
})

describe("mail persisted state normalization", () => {
  it("normalizes persisted id lists and rejects corrupt values", () => {
    const initial = createInitialMailState()

    expect(normalizeMailState(null)).toEqual(initial)
    expect(normalizeMailState("corrupt")).toEqual(initial)
    expect(
      normalizeMailState({
        readIds: "bad",
        starredIds: {},
        trashedIds: null,
      })
    ).toEqual(initial)

    expect(
      normalizeMailState({
        readIds: ["github-welcome", "github-welcome", "missing", 42],
        starredIds: [],
        trashedIds: ["linkedin-welcome"],
      })
    ).toEqual({
      readIds: ["github-welcome"],
      starredIds: [],
      trashedIds: ["linkedin-welcome"],
    })
  })
})

describe("mail folder labels", () => {
  it("falls back to a generic label for unknown folders", () => {
    expect(getFolderLabel("missing" as never)).toBe("Mail")
  })
})

describe("mail folder filtering and search", () => {
  const initial = createInitialMailState()
  const state = {
    readIds: [...initial.readIds, "github-welcome"],
    starredIds: ["linkedin-welcome", "github-security"],
    trashedIds: ["github-security"],
  }

  it("filters inbox, unread, starred, and trash folders", () => {
    expect(filterMailMessages(MAIL_MESSAGES, state, "inbox")).toHaveLength(5)

    const unreadIds = filterMailMessages(MAIL_MESSAGES, state, "unread").map(
      (message) => message.id
    )
    expect(unreadIds).toEqual(["linkedin-welcome", "instagram-welcome"])

    const starredIds = filterMailMessages(MAIL_MESSAGES, state, "starred").map(
      (message) => message.id
    )
    expect(starredIds).toEqual(["linkedin-welcome"])

    const trashIds = filterMailMessages(MAIL_MESSAGES, state, "trash").map(
      (message) => message.id
    )
    expect(trashIds).toEqual(["github-security"])
  })

  it("returns no messages for the contact view", () => {
    expect(filterMailMessages(MAIL_MESSAGES, state, "contact")).toEqual([])
    expect(
      filterMailMessages(MAIL_MESSAGES, state, "contact", "github")
    ).toEqual([])
  })

  it("searches subjects, bodies, bullets, and platform names regardless of case", () => {
    const initial = createInitialMailState()

    expect(
      filterMailMessages(MAIL_MESSAGES, initial, "inbox", "two-factor").map(
        (message) => message.id
      )
    ).toEqual(["github-security"])

    expect(
      filterMailMessages(MAIL_MESSAGES, initial, "inbox", "  SECURE  ").map(
        (message) => message.id
      )
    ).toEqual(["github-security"])

    const linkedin = filterMailMessages(
      MAIL_MESSAGES,
      initial,
      "inbox",
      "linkedin"
    ).map((message) => message.id)
    expect(linkedin).toEqual(["linkedin-welcome", "linkedin-suggestions"])

    expect(
      filterMailMessages(MAIL_MESSAGES, initial, "inbox", "no-match-here")
    ).toEqual([])
  })

  it("searches within the trash folder", () => {
    const ids = filterMailMessages(MAIL_MESSAGES, state, "trash", "two-factor")
    expect(ids.map((message) => message.id)).toEqual(["github-security"])
  })

  it("counts unread messages while ignoring trashed messages", () => {
    const initial = createInitialMailState()
    expect(
      countUnreadMessages(MAIL_MESSAGES, {
        ...initial,
        trashedIds: ["github-welcome"],
      })
    ).toBe(2)
    expect(
      countUnreadMessages(MAIL_MESSAGES, {
        ...initial,
        readIds: [...initial.readIds, "linkedin-welcome"],
      })
    ).toBe(2)
  })

  it("counts trashed messages and ignores unknown ids", () => {
    const initial = createInitialMailState()
    expect(countTrashedMessages(MAIL_MESSAGES, initial)).toBe(0)
    expect(
      countTrashedMessages(MAIL_MESSAGES, {
        ...initial,
        trashedIds: ["github-welcome", "missing-id"],
      })
    ).toBe(1)
  })

  it("returns folder labels for the rail and list header", () => {
    expect(getFolderLabel("inbox")).toBe("Inbox")
    expect(getFolderLabel("starred")).toBe("Starred")
    expect(getFolderLabel("contact")).toBe("Contact")
  })
})
