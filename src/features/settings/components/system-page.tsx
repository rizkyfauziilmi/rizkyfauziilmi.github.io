import * as React from "react"
import { HardDrive, Info, Monitor } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { OsdSettings } from "@/features/settings/components/osd-settings"
import { ResetSystemSettings } from "@/features/settings/components/reset-system-settings"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { getInitials } from "@/lib/common/initials"
import { USER, getDeviceName } from "@/lib/session/profile"
import { isOpfsSupported } from "@/lib/wallpapers/opfs"
import {
  formatStorageBytes,
  getWallpaperStorageSummary,
} from "@/lib/wallpapers/storage"
import { OPFS_UNAVAILABLE_MESSAGE } from "@/lib/wallpapers/validation"
import { useWallpapersStore } from "@/store/wallpapers"

function DeviceAboutSection() {
  const [deviceName] = React.useState(getDeviceName)

  return (
    <SettingsSection
      id="device"
      title="Device"
      description="Current portfolio profile and device."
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
      <p className="text-xs text-muted-foreground">
        This desktop is a personal portfolio project, presented as a simulated
        operating system.
      </p>
    </SettingsSection>
  )
}

function StorageSection({
  onManageWallpapers,
}: {
  onManageWallpapers: () => void
}) {
  const wallpapers = useWallpapersStore((state) => state.wallpapers)
  const [opfsSupported] = React.useState(() => isOpfsSupported())
  const summary = React.useMemo(
    () => getWallpaperStorageSummary(wallpapers),
    [wallpapers]
  )
  const countLabel = `${summary.count} uploaded ${
    summary.count === 1 ? "wallpaper" : "wallpapers"
  }`

  return (
    <SettingsSection
      id="storage"
      title="Storage"
      description="Uploaded wallpapers stored in this browser."
      action={
        <Badge variant={opfsSupported ? "secondary" : "outline"}>
          {opfsSupported ? "OPFS available" : "OPFS unavailable"}
        </Badge>
      }
    >
      <ItemGroup className="gap-2">
        <Item variant="muted" size="sm">
          <ItemMedia variant="icon">
            <HardDrive aria-hidden="true" />
          </ItemMedia>
          <ItemContent className="min-w-0">
            <ItemTitle>{countLabel}</ItemTitle>
            <ItemDescription>
              {opfsSupported
                ? `${formatStorageBytes(summary.totalBytes)} stored in browser OPFS.`
                : "Browser OPFS is unavailable; uploads are disabled."}
            </ItemDescription>
          </ItemContent>
        </Item>
      </ItemGroup>

      {!opfsSupported ? (
        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Wallpaper storage unavailable</AlertTitle>
          <AlertDescription>{OPFS_UNAVAILABLE_MESSAGE}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={onManageWallpapers}
      >
        Manage wallpapers
      </Button>
    </SettingsSection>
  )
}

/** System information, wallpaper storage summary, and site-wide reset. */
export function SystemPage({
  onManageWallpapers,
}: {
  onManageWallpapers: () => void
}) {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">System</h1>
          <p className="text-sm text-muted-foreground">
            Review device and storage details, choose on-screen display events,
            or reset this site.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <DeviceAboutSection />
          <OsdSettings />
          <StorageSection onManageWallpapers={onManageWallpapers} />
          <ResetSystemSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
