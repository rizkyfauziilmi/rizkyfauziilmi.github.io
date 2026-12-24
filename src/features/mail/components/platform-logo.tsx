import type { ComponentType, SVGProps } from "react"
import {
  GitHubDark,
  GitHubLight,
  Instagram,
  LinkedIn,
  WhatsApp,
} from "@ridemountainpig/svgl-react"

import type { ContactPlatformId } from "@/lib/mail/platforms"
import { cn } from "@/lib/utils"

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

type IconSpec =
  | { kind: "single"; Icon: IconComponent }
  | { kind: "themed"; Light: IconComponent; Dark: IconComponent }

const LOGO_CLASS = "size-4 shrink-0"

const PLATFORM_ICONS: Record<ContactPlatformId, IconSpec> = {
  github: { kind: "themed", Light: GitHubLight, Dark: GitHubDark },
  linkedin: { kind: "single", Icon: LinkedIn },
  instagram: { kind: "single", Icon: Instagram },
  whatsapp: { kind: "single", Icon: WhatsApp },
}

type PlatformLogoProps = {
  platformId: ContactPlatformId
  className?: string
}

/** Renders a platform or contact mark for senders and contact buttons. */
export function PlatformLogo({ platformId, className }: PlatformLogoProps) {
  const spec = PLATFORM_ICONS[platformId]

  if (spec.kind === "themed") {
    return (
      <>
        <spec.Light
          aria-hidden="true"
          className={cn(LOGO_CLASS, "dark:hidden", className)}
        />
        <spec.Dark
          aria-hidden="true"
          className={cn(LOGO_CLASS, "hidden dark:block", className)}
        />
      </>
    )
  }

  return <spec.Icon aria-hidden="true" className={cn(LOGO_CLASS, className)} />
}
