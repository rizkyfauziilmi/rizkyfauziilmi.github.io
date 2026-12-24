import { ExternalLink, Info } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { PlatformLogo } from "@/features/mail/components/platform-logo"
import type { MailPlatform } from "@/lib/mail/platforms"

type MailAccountCardProps = {
  platform: MailPlatform
}

/** Platform account summary with real profile link and simulation note. */
export function MailAccountCard({ platform }: MailAccountCardProps) {
  return (
    <Card
      size="sm"
      role="region"
      aria-label="Account details"
      className="ring-border/70"
    >
      <CardHeader className="flex flex-row items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background">
          <PlatformLogo platformId={platform.id} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle
            role="heading"
            aria-level={3}
            className="truncate text-sm font-semibold"
          >
            {platform.name}
          </CardTitle>
          <CardDescription className="truncate text-xs">
            Simulated sender
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-muted/50 px-2.5 py-2 text-xs">
          <dt className="text-muted-foreground">Account</dt>
          <dd className="truncate font-medium text-foreground">
            {platform.account}
          </dd>
          <dt className="text-muted-foreground">Sender</dt>
          <dd className="truncate text-foreground/80">
            {platform.senderEmail}
          </dd>
        </dl>
      </CardContent>

      <CardFooter className="flex-col items-stretch gap-3 border-t-0 bg-transparent">
        <Button
          nativeButton={false}
          render={
            <a href={platform.profileUrl} target="_blank" rel="noreferrer" />
          }
          aria-label={`Open ${platform.name} account (opens in a new tab)`}
          className="w-full"
        >
          Open Account
          <ExternalLink aria-hidden="true" />
        </Button>

        <Alert
          role="note"
          className="border-0 bg-transparent p-0 text-[11px] leading-relaxed text-muted-foreground"
        >
          <Info aria-hidden="true" />
          <AlertDescription className="text-[11px] leading-relaxed">
            This email is simulated for the KyraOS portfolio. No real message
            was sent.
          </AlertDescription>
        </Alert>
      </CardFooter>
    </Card>
  )
}
