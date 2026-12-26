import type { ReactNode } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

type SettingsSectionProps = {
  id: string
  title: string
  description: string
  action?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
}

/** Card section with heading and description shared by Settings pages. */
export function SettingsSection({
  id,
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: SettingsSectionProps) {
  const headingId = `${id}-heading`

  return (
    <Card
      size="sm"
      aria-labelledby={headingId}
      className={cn("gap-3", className)}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <CardTitle
            id={headingId}
            role="heading"
            aria-level={2}
            className="text-sm font-medium"
          >
            {title}
          </CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
        {action ? <div className="shrink-0 self-start">{action}</div> : null}
      </CardHeader>
      <CardContent className={cn("flex flex-col gap-4", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  )
}
