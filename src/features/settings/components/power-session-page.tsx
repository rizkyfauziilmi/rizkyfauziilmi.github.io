import { ScrollArea } from "@/components/ui/scroll-area"
import { AccountSessionSettings } from "@/features/settings/components/account-session-settings"
import { AutoLockSettings } from "@/features/settings/components/auto-lock-settings"
import { BatterySettings } from "@/features/settings/components/battery-settings"
import { CaffeineSettings } from "@/features/settings/components/caffeine-settings"
import { FingerprintSettings } from "@/features/settings/components/fingerprint-settings"

/** Power, auto-lock, fingerprint unlock, and account session settings. */
export function PowerSessionPage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">
            Power & Session
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage battery status, idle locking, fingerprint unlock, and the
            current session.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <BatterySettings />
          <CaffeineSettings />
          <AutoLockSettings />
          <FingerprintSettings />
          <AccountSessionSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
