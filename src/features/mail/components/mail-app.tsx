import * as React from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { MailContact } from "@/features/mail/components/mail-contact"
import { MailList } from "@/features/mail/components/mail-list"
import { MailRail } from "@/features/mail/components/mail-rail"
import { MailReader } from "@/features/mail/components/mail-reader"
import {
  countTrashedMessages,
  countUnreadMessages,
  filterMailMessages,
  type MailFolder,
  type MailState,
} from "@/lib/mail/mail"
import { getMailMessage, MAIL_MESSAGES } from "@/lib/mail/mail-data"
import { cn } from "@/lib/utils"
import { useMailStore } from "@/store/mail"

type CompactPane = "list" | "reader"

function firstVisibleId(folder: MailFolder, state: MailState, query = "") {
  if (folder === "contact") return null
  return filterMailMessages(MAIL_MESSAGES, state, folder, query)[0]?.id ?? null
}

/** Simulated mail client with folders, search, reader, and contact view. */
export function MailApp() {
  const mailbox = useMailStore()
  const mailState: MailState = {
    readIds: mailbox.readIds,
    starredIds: mailbox.starredIds,
    trashedIds: mailbox.trashedIds,
  }
  const { markRead, markUnread, toggleStar, trashMessage, restoreMessage } =
    mailbox

  const [folder, setFolder] = React.useState<MailFolder>("inbox")
  const [query, setQuery] = React.useState("")
  const [compactPane, setCompactPane] = React.useState<CompactPane>("list")
  const [selectedId, setSelectedId] = React.useState<string | null>(() =>
    firstVisibleId("inbox", useMailStore.getState())
  )

  const visibleMessages = filterMailMessages(
    MAIL_MESSAGES,
    mailState,
    folder,
    query
  )
  const unreadCount = countUnreadMessages(MAIL_MESSAGES, mailState)
  const trashedCount = countTrashedMessages(MAIL_MESSAGES, mailState)
  const candidate = folder === "contact" ? null : getMailMessage(selectedId)
  const selectedMessage =
    candidate &&
    (folder === "trash"
      ? mailState.trashedIds.includes(candidate.id)
      : !mailState.trashedIds.includes(candidate.id))
      ? candidate
      : null

  const selectFolder = (next: MailFolder) => {
    setFolder(next)
    setQuery("")
    setCompactPane("list")
    setSelectedId(firstVisibleId(next, mailState))
  }

  const updateQuery = (value: string) => {
    setQuery(value)
    if (folder === "contact") return

    const nextMessages = filterMailMessages(
      MAIL_MESSAGES,
      mailState,
      folder,
      value
    )
    setSelectedId((current) =>
      current && nextMessages.some((message) => message.id === current)
        ? current
        : (nextMessages[0]?.id ?? null)
    )
  }

  const selectMessage = (id: string) => {
    setSelectedId(id)
    setCompactPane("reader")
    if (!mailState.readIds.includes(id)) {
      markRead(id)
    }
  }

  const selectNextAfterRemoval = () => {
    const nextMessages = filterMailMessages(
      MAIL_MESSAGES,
      useMailStore.getState(),
      folder,
      query
    )
    setSelectedId(nextMessages[0]?.id ?? null)
    if (nextMessages.length === 0) {
      setCompactPane("list")
    }
  }

  const handleTrash = (id: string) => {
    trashMessage(id)
    selectNextAfterRemoval()
  }

  const handleRestore = (id: string) => {
    restoreMessage(id)
    selectNextAfterRemoval()
  }

  const toggleRead = (id: string) => {
    if (mailState.readIds.includes(id)) {
      markUnread(id)
    } else {
      markRead(id)
    }
  }

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "52px" } as React.CSSProperties}
      className="@container/mail flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground"
    >
      <MailRail
        folder={folder}
        unreadCount={unreadCount}
        trashedCount={trashedCount}
        onSelectFolder={selectFolder}
      />

      {folder === "contact" ? (
        <div className="min-h-0 min-w-0 flex-1">
          <MailContact />
        </div>
      ) : (
        <>
          <div
            className={cn(
              "min-h-0 min-w-0 flex-col @xl/mail:flex @xl/mail:w-60 @xl/mail:flex-none @xl/mail:border-r @xl/mail:border-border",
              compactPane === "list" ? "flex flex-1" : "hidden"
            )}
          >
            <MailList
              folder={folder}
              query={query}
              messages={visibleMessages}
              selectedId={selectedId}
              mailState={mailState}
              onQueryChange={updateQuery}
              onSelect={selectMessage}
            />
          </div>

          <div
            className={cn(
              "min-h-0 min-w-0 flex-1 flex-col @xl/mail:flex",
              compactPane === "reader" ? "flex" : "hidden"
            )}
          >
            <MailReader
              message={selectedMessage}
              read={
                selectedMessage
                  ? mailState.readIds.includes(selectedMessage.id)
                  : false
              }
              starred={
                selectedMessage
                  ? mailState.starredIds.includes(selectedMessage.id)
                  : false
              }
              trashed={
                selectedMessage
                  ? mailState.trashedIds.includes(selectedMessage.id)
                  : false
              }
              onToggleRead={() =>
                selectedMessage && toggleRead(selectedMessage.id)
              }
              onToggleStar={() =>
                selectedMessage && toggleStar(selectedMessage.id)
              }
              onTrash={() => selectedMessage && handleTrash(selectedMessage.id)}
              onRestore={() =>
                selectedMessage && handleRestore(selectedMessage.id)
              }
              onBack={() => setCompactPane("list")}
            />
          </div>
        </>
      )}
    </SidebarProvider>
  )
}
