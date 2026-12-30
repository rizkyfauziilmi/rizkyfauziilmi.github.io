import {
  CodeXml,
  Compass,
  FileText,
  Folder,
  Gamepad2,
  LibraryBig,
  Mail,
  Music,
  Settings,
  SquareTerminal,
  type LucideIcon,
  type LucideProps,
} from "lucide-react"

import type { AppId } from "@/lib/window/apps"

const APP_ICONS: Record<AppId, LucideIcon> = {
  finder: Folder,
  browser: Compass,
  code: CodeXml,
  terminal: SquareTerminal,
  library: LibraryBig,
  games: Gamepad2,
  mail: Mail,
  music: Music,
  settings: Settings,
  viewer: FileText,
}

/** Returns the Lucide icon used for an app in the dock and window titles. */
export function getAppIcon(appId: AppId): LucideIcon {
  return APP_ICONS[appId]
}

/** Renders the icon for an app id with standard Lucide props. */
export function AppIcon({ appId, ...props }: { appId: AppId } & LucideProps) {
  const Icon = APP_ICONS[appId]
  return <Icon {...props} />
}
