import { Star } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PlatformLogo } from "@/features/mail/components/platform-logo"
import type { MailMessage } from "@/lib/mail/mail-data"
import { MAIL_PLATFORMS } from "@/lib/mail/platforms"
import { cn } from "@/lib/utils"

type MailListItemProps = {
  message: MailMessage
  selected: boolean
  read: boolean
  starred: boolean
  onSelect: () => void
}

/** One row in the mail list with platform mark, subject, preview, and date. */
export function MailListItem({
  message,
  selected,
  read,
  starred,
  onSelect,
}: MailListItemProps) {
  const platform = MAIL_PLATFORMS[message.platformId]

  return (
    <div role="listitem" className="border-b border-border/60 last:border-b-0">
      <Button
        type="button"
        variant="ghost"
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex h-auto w-full cursor-pointer flex-col items-stretch justify-start gap-1.5 rounded-none px-3 py-3 text-left font-normal whitespace-normal transition-colors",
          selected ? "bg-primary/10 hover:bg-primary/10" : "hover:bg-muted/60"
        )}
      >
        <span className="flex items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/60 bg-background">
            <PlatformLogo
              platformId={message.platformId}
              className="size-3.5"
            />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span
              className={cn(
                "truncate text-xs",
                read
                  ? "font-medium text-muted-foreground"
                  : "font-semibold text-foreground"
              )}
            >
              {platform.name}
            </span>
            <span className="truncate text-[11px] text-muted-foreground">
              {platform.account}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
            {starred && (
              <Star
                aria-hidden="true"
                className="size-3 fill-primary text-primary"
              />
            )}
            {message.dateLabel}
          </span>
        </span>
        <span className="flex items-start gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "mt-1.5 size-1.5 shrink-0 rounded-full",
              read ? "bg-transparent" : "bg-primary"
            )}
          />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              className={cn(
                "line-clamp-1 text-[13px] leading-snug",
                read
                  ? "font-medium text-foreground/85"
                  : "font-semibold text-foreground"
              )}
            >
              <span className="sr-only">{read ? "Read: " : "Unread: "}</span>
              {message.subject}
            </span>
            <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">
              {message.preview}
            </span>
          </span>
        </span>
      </Button>
    </div>
  )
}
