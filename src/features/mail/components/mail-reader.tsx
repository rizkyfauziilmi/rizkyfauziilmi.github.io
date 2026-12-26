import {
  ArrowLeft,
  CircleCheck,
  Mail,
  MailOpen,
  RotateCcw,
  Star,
  Trash2,
  WifiOff,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { PlatformLogo } from "@/features/mail/components/platform-logo"
import { MailAccountCard } from "@/features/mail/components/mail-account-card"
import type { MailMessage } from "@/lib/mail/mail-data"
import { MAIL_PLATFORMS } from "@/lib/mail/platforms"
import { cn } from "@/lib/utils"

const OFFLINE_ACTION_TITLE = "Connect to Wi-Fi to use this action"

type MailReaderProps = {
  message: MailMessage | null
  offline: boolean
  read: boolean
  starred: boolean
  trashed: boolean
  onToggleRead: () => void
  onToggleStar: () => void
  onTrash: () => void
  onRestore: () => void
  onBack: () => void
}

/** Reading pane for a message, with folder actions and the account card. */
export function MailReader({
  message,
  offline,
  read,
  starred,
  trashed,
  onToggleRead,
  onToggleStar,
  onTrash,
  onRestore,
  onBack,
}: MailReaderProps) {
  if (!message) {
    return (
      <Empty className="h-full flex-1 border-0 bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MailOpen aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Select a message</EmptyTitle>
          <EmptyDescription>
            Choose an email from the list to read it here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const platform = MAIL_PLATFORMS[message.platformId]

  return (
    <article className="flex h-full min-h-0 flex-col bg-card">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            aria-label="Back to message list"
            className="@xl/mail:hidden"
          >
            <ArrowLeft aria-hidden="true" />
            Back
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleRead}
            disabled={offline}
            aria-label={read ? "Mark as unread" : "Mark as read"}
            title={
              offline
                ? OFFLINE_ACTION_TITLE
                : read
                  ? "Mark as unread"
                  : "Mark as read"
            }
          >
            {read ? (
              <Mail aria-hidden="true" />
            ) : (
              <MailOpen aria-hidden="true" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleStar}
            disabled={offline}
            aria-label={starred ? "Unstar message" : "Star message"}
            aria-pressed={starred}
            title={
              offline
                ? OFFLINE_ACTION_TITLE
                : starred
                  ? "Unstar message"
                  : "Star message"
            }
          >
            <Star
              aria-hidden="true"
              className={cn(starred && "fill-primary text-primary")}
            />
          </Button>
          {trashed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onRestore}
              disabled={offline}
              aria-label="Restore message"
              title={offline ? OFFLINE_ACTION_TITLE : "Restore message"}
            >
              <RotateCcw aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onTrash}
              disabled={offline}
              aria-label="Move to trash"
              title={offline ? OFFLINE_ACTION_TITLE : "Move to trash"}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>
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
      </div>

      {offline && (
        <div className="shrink-0 border-b border-border/70 p-2.5">
          <Alert className="border-rose/25 bg-rose/5 px-2.5 py-2">
            <WifiOff aria-hidden="true" className="text-rose" />
            <AlertTitle className="text-xs">Offline mode</AlertTitle>
            <AlertDescription className="text-[11px]">
              Cached messages stay readable, but read, star, and trash actions
              are disabled until Wi-Fi reconnects.
            </AlertDescription>
          </Alert>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 sm:p-5">
          <header className="flex flex-col gap-3">
            <h2 className="font-heading text-lg leading-snug font-semibold tracking-tight text-balance">
              {message.subject}
            </h2>
            <Item className="flex-nowrap items-center gap-2.5 p-0">
              <ItemMedia className="size-8 rounded-lg border border-border/70 bg-background">
                <PlatformLogo
                  platformId={message.platformId}
                  className="size-4"
                />
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0">
                <ItemTitle className="text-sm font-medium">
                  {platform.name}
                </ItemTitle>
                <ItemDescription className="text-xs">
                  {platform.senderEmail}
                </ItemDescription>
              </ItemContent>
              <span className="shrink-0 text-[11px] text-muted-foreground">
                {message.dateLabel}
              </span>
            </Item>
          </header>

          <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground/90">
            <p>{message.greeting}</p>
            {message.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            {message.bullets && message.bullets.length > 0 && (
              <ul className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/40 p-3">
                {message.bullets.map((bullet, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CircleCheck
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-muted-foreground">{message.closing}</p>
          </div>

          <MailAccountCard platform={platform} />
        </div>
      </div>
    </article>
  )
}
