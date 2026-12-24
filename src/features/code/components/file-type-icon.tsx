import { Braces, FileCode2, FileText, type LucideIcon } from "lucide-react"

import type { WorkspaceLanguage } from "@/lib/code/workspace"
import { cn } from "@/lib/utils"

const FILE_ICONS: Record<WorkspaceLanguage, LucideIcon> = {
  json: Braces,
  markdown: FileText,
  typescript: FileCode2,
  yaml: FileCode2,
}

type FileTypeIconProps = {
  language: WorkspaceLanguage
  className?: string
}

/** Small file glyph chosen from the file's syntax language. */
export function FileTypeIcon({ language, className }: FileTypeIconProps) {
  const Icon = FILE_ICONS[language]
  return (
    <Icon
      aria-hidden="true"
      className={cn("size-3.5 shrink-0 text-muted-foreground", className)}
    />
  )
}
