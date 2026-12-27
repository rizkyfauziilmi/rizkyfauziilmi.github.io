import { MAIL_MESSAGES, type MailMessage } from "@/lib/mail/mail-data"
import { MAIL_PLATFORMS } from "@/lib/mail/platforms"

/** Persisted message ids for read, starred, and trashed state. */
export type MailState = {
  readIds: string[]
  starredIds: string[]
  trashedIds: string[]
}

/** Views available from the mail rail; `contact` replaces list and reader. */
export type MailFolder = "inbox" | "unread" | "starred" | "trash" | "contact"

/** Navigation entries for the mail rail. */
export type MailFolderEntry = {
  id: MailFolder
  label: string
}

/** Folder definitions rendered by the rail and list header. */
export const MAIL_FOLDERS: MailFolderEntry[] = [
  { id: "inbox", label: "Inbox" },
  { id: "unread", label: "Unread" },
  { id: "starred", label: "Starred" },
  { id: "trash", label: "Trash" },
  { id: "contact", label: "Contact" },
]

/** Returns the display label for a mail folder. */
export function getFolderLabel(folder: MailFolder) {
  return MAIL_FOLDERS.find((entry) => entry.id === folder)?.label ?? "Mail"
}

/** Builds the initial read/starred/trash state from seed message flags. */
export function createInitialMailState(): MailState {
  return {
    readIds: MAIL_MESSAGES.filter((message) => message.initialRead).map(
      (message) => message.id
    ),
    starredIds: MAIL_MESSAGES.filter((message) => message.initialStarred).map(
      (message) => message.id
    ),
    trashedIds: [],
  }
}

const MAIL_MESSAGE_IDS = new Set(MAIL_MESSAGES.map((message) => message.id))

function normalizeMailIds(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback
  return [
    ...new Set(
      value.filter(
        (id): id is string => typeof id === "string" && MAIL_MESSAGE_IDS.has(id)
      )
    ),
  ]
}

/** Normalizes persisted mailbox ids, dropping invalid, unknown, and duplicate entries. */
export function normalizeMailState(input: unknown): MailState {
  const raw =
    typeof input === "object" && input !== null
      ? (input as Partial<Record<keyof MailState, unknown>>)
      : {}
  const initial = createInitialMailState()
  return {
    readIds: normalizeMailIds(raw.readIds, initial.readIds),
    starredIds: normalizeMailIds(raw.starredIds, initial.starredIds),
    trashedIds: normalizeMailIds(raw.trashedIds, initial.trashedIds),
  }
}

function messageMatchesQuery(message: MailMessage, tokens: string[]) {
  if (tokens.length === 0) return true

  const platform = MAIL_PLATFORMS[message.platformId]
  const haystack = [
    message.subject,
    message.preview,
    message.greeting,
    message.closing,
    ...message.paragraphs,
    ...(message.bullets ?? []),
    platform.name,
    platform.account,
    platform.senderEmail,
  ]
    .join(" ")
    .toLowerCase()

  return tokens.every((token) => haystack.includes(token))
}

/** Filters messages by folder selection and whitespace-separated search terms. */
export function filterMailMessages(
  messages: MailMessage[],
  state: MailState,
  folder: MailFolder,
  query = ""
): MailMessage[] {
  if (folder === "contact") return []

  const trashed = new Set(state.trashedIds)
  const read = new Set(state.readIds)
  const starred = new Set(state.starredIds)
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)

  return messages.filter((message) => {
    const isTrashed = trashed.has(message.id)

    if (folder === "trash") {
      if (!isTrashed) return false
    } else {
      if (isTrashed) return false
      if (folder === "unread" && read.has(message.id)) return false
      if (folder === "starred" && !starred.has(message.id)) return false
    }

    return messageMatchesQuery(message, tokens)
  })
}

/** Counts unread messages that are not in the trash. */
export function countUnreadMessages(messages: MailMessage[], state: MailState) {
  const read = new Set(state.readIds)
  const trashed = new Set(state.trashedIds)
  return messages.filter(
    (message) => !read.has(message.id) && !trashed.has(message.id)
  ).length
}

/** Counts known messages currently marked as trashed. */
export function countTrashedMessages(
  messages: MailMessage[],
  state: MailState
) {
  const trashed = new Set(state.trashedIds)
  return messages.filter((message) => trashed.has(message.id)).length
}
