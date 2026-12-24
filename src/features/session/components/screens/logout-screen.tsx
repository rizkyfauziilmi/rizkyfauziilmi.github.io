import { motion } from "motion/react"
import { ChevronRight } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ShutdownButton } from "@/features/session/components/actions/shutdown-button"
import { getInitials } from "@/lib/common/initials"
import { getDeviceName, USERS } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"

/** User picker shown after logout; selecting a user returns to the lock screen. */
export function LogoutScreen() {
  const selectUser = useSessionStore((state) => state.selectUser)
  const deviceName = getDeviceName()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose a user"
      className="fixed inset-0 isolate z-[100] flex items-center justify-center overflow-hidden bg-background/30 px-6 text-foreground backdrop-blur-3xl backdrop-saturate-150"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,color-mix(in_oklab,var(--color-foreground)_8%,transparent),transparent_60%)]"
      />
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative flex w-full max-w-sm flex-col items-center gap-5"
      >
        <h1 className="text-center text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
          Choose a user
        </h1>
        <Card className="w-full gap-0 rounded-2xl border border-foreground/10 bg-card/30 p-1.5 shadow-2xl ring-0 backdrop-blur-xl">
          <ItemGroup className="gap-1.5">
            {USERS.map((user) => (
              <Item
                key={user.id}
                variant="interactive"
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="auto"
                    aria-label={`Sign in as ${user.name}`}
                    onClick={() => selectUser(user.id)}
                  />
                }
              >
                <ItemMedia>
                  <Avatar className="size-12">
                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                    <AvatarFallback className="text-sm">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{user.name}</ItemTitle>
                  <ItemDescription className="text-xs">
                    {deviceName}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </Card>
      </motion.div>
      <ShutdownButton />
    </div>
  )
}
