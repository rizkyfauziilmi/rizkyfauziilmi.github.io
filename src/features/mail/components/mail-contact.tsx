import { Gmail } from "@ridemountainpig/svgl-react"
import { WifiOff } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ContactForm } from "@/features/mail/components/contact-form"
import { PlatformLogo } from "@/features/mail/components/platform-logo"
import { getInitials } from "@/lib/common/initials"
import { CONTACT_EMAIL } from "@/features/mail/lib/contact"
import { CONTACT_PLATFORM_LIST } from "@/lib/mail/platforms"
import { USER } from "@/lib/session/profile"

type MailContactProps = {
  offline: boolean
}

/** Contact view with profile links, email shortcut, and the message form. */
export function MailContact({ offline }: MailContactProps) {
  return (
    <div className="h-full min-h-0 overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 sm:p-6">
        <header className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                Contact
              </p>
              {offline && (
                <Badge
                  variant="outline"
                  title="Offline mode: sending messages is disabled"
                  className="h-5 gap-1 px-1.5 text-[10px] font-normal text-muted-foreground"
                >
                  <WifiOff aria-hidden="true" className="size-3 text-rose" />
                  Offline
                </Badge>
              )}
            </div>
            <h2 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
              Get in touch
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
              Have a project in mind, a question, or just want to say hello?
              Send a message or find me on one of the platforms below.
            </p>
          </div>

          <Card size="sm" className="gap-3 ring-border/70">
            <CardContent className="flex flex-col gap-3">
              <Item className="flex-nowrap items-center gap-3 p-0">
                <ItemMedia>
                  <Avatar size="lg" className="size-11">
                    <AvatarImage src={USER.avatarUrl} alt={USER.name} />
                    <AvatarFallback>{getInitials(USER.name)}</AvatarFallback>
                  </Avatar>
                </ItemMedia>
                <ItemContent className="min-w-0 gap-0.5">
                  <ItemTitle className="text-sm font-semibold">
                    {USER.name}
                  </ItemTitle>
                  <ItemDescription className="text-xs">
                    {USER.role}
                  </ItemDescription>
                  <ItemDescription className="text-xs break-all">
                    {CONTACT_EMAIL}
                  </ItemDescription>
                </ItemContent>
              </Item>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  nativeButton={false}
                  variant="outline"
                  size="sm"
                  render={<a href={`mailto:${CONTACT_EMAIL}`} />}
                >
                  <Gmail aria-hidden="true" className="size-3.5" />
                  Email
                </Button>
                {CONTACT_PLATFORM_LIST.map((platform) => (
                  <Button
                    key={platform.id}
                    nativeButton={false}
                    variant="outline"
                    size="sm"
                    render={
                      <a
                        href={platform.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                      />
                    }
                  >
                    <PlatformLogo
                      platformId={platform.id}
                      className="size-3.5"
                    />
                    {platform.name}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </header>

        <Card size="sm" className="gap-4">
          <CardHeader>
            <CardTitle>Send a message</CardTitle>
            <CardDescription>
              The form opens your email app with everything prefilled.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ContactForm />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
