import * as React from "react"
import { Lock, Monitor } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { getInitials } from "@/lib/common/initials"
import { USER, getDeviceName } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"

/** Read-only account/device summary with a direct lock action. */
export function AccountSessionSettings() {
  const lock = useSessionStore((state) => state.lock)
  const [deviceName] = React.useState(getDeviceName)

  return (
    <SettingsSection
      id="account-session"
      title="Account & session"
      description="Current account and device information."
    >
      <ItemGroup className="gap-2">
        <Item variant="muted" size="sm">
          <ItemMedia>
            <Avatar className="size-9">
              <AvatarImage src={USER.avatarUrl} alt={USER.name} />
              <AvatarFallback className="text-xs">
                {getInitials(USER.name)}
              </AvatarFallback>
            </Avatar>
          </ItemMedia>
          <ItemContent className="min-w-0">
            <ItemTitle>{USER.name}</ItemTitle>
            <ItemDescription>{USER.role}</ItemDescription>
          </ItemContent>
        </Item>
        <Item variant="muted" size="sm">
          <ItemMedia variant="icon">
            <Monitor aria-hidden="true" />
          </ItemMedia>
          <ItemContent className="min-w-0">
            <ItemTitle>{deviceName}</ItemTitle>
            <ItemDescription>Device name</ItemDescription>
          </ItemContent>
        </Item>
      </ItemGroup>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={lock}
      >
        <Lock aria-hidden="true" />
        Lock now
      </Button>
      <p className="text-xs text-muted-foreground">
        Lock pauses Music while keeping your place. Logout and shutdown remain
        in the Session overlay opened from Control Center.
      </p>
    </SettingsSection>
  )
}
