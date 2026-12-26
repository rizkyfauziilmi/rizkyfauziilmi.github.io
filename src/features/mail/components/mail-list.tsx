import { Inbox, Search, WifiOff, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { MailListItem } from "@/features/mail/components/mail-list-item"
import type { MailMessage } from "@/lib/mail/mail-data"
import {
  getFolderLabel,
  type MailFolder,
  type MailState,
} from "@/lib/mail/mail"

function getEmptyCopy(folder: MailFolder, query: string) {
  if (query.trim()) {
    return "Try a different search term or clear the search."
  }

  switch (folder) {
    case "unread":
      return "You are all caught up. New unread messages will appear here."
    case "starred":
      return "Star an email from the reader to keep it here."
    case "trash":
      return "Messages you move to trash will appear here."
    default:
      return "Your inbox is empty."
  }
}

type MailListProps = {
  folder: MailFolder
  query: string
  messages: MailMessage[]
  selectedId: string | null
  mailState: MailState
  offline: boolean
  onQueryChange: (query: string) => void
  onSelect: (id: string) => void
}

/** Searchable message list for the active folder. */
export function MailList({
  folder,
  query,
  messages,
  selectedId,
  mailState,
  offline,
  onQueryChange,
  onSelect,
}: MailListProps) {
  const label = getFolderLabel(folder)

  return (
    <section
      aria-label={`${label} messages`}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex shrink-0 flex-col gap-2 border-b border-border/70 p-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {label}
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            {offline && (
              <Badge
                variant="outline"
                title="Offline mode: mailbox actions are disabled"
                className="h-5 gap-1 px-1.5 text-[10px] font-normal text-muted-foreground"
              >
                <WifiOff aria-hidden="true" className="size-3 text-rose" />
                Offline
              </Badge>
            )}
            <Badge
              variant="secondary"
              className="h-5 min-w-5 justify-center px-1.5 text-[10px] font-normal tabular-nums"
            >
              {messages.length}
            </Badge>
          </div>
        </div>
        <InputGroup className="h-8">
          <InputGroupAddon align="inline-start">
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search mail"
            aria-label="Search mail"
            autoComplete="off"
            className="[&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => onQueryChange("")}
              >
                <X aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </div>

      <div
        role="list"
        aria-label={`${label} message list`}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        {messages.length > 0 ? (
          messages.map((message) => (
            <MailListItem
              key={message.id}
              message={message}
              selected={selectedId === message.id}
              read={mailState.readIds.includes(message.id)}
              starred={mailState.starredIds.includes(message.id)}
              onSelect={() => onSelect(message.id)}
            />
          ))
        ) : (
          <Empty className="h-full flex-1 border-0 p-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Inbox aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No messages</EmptyTitle>
              <EmptyDescription>{getEmptyCopy(folder, query)}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </section>
  )
}
