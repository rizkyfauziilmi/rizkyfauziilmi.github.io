import * as React from "react"
import { ChevronRight, Folder, FolderOpen } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { FileTypeIcon } from "@/features/code/components/file-type-icon"
import { WORKSPACE_TREE, type WorkspaceFile } from "@/lib/code/workspace"
import { cn } from "@/lib/utils"

const ACTIVE_FILE_CLASS =
  "data-active:bg-primary/10 data-active:text-primary data-active:hover:bg-primary/15 data-active:hover:text-primary"

type ExplorerFileProps = {
  file: WorkspaceFile
  active: boolean
  open: boolean
  onOpenFile: (path: string) => void
}

function ExplorerFileButton({
  file,
  active,
  open,
  onOpenFile,
}: ExplorerFileProps) {
  return (
    <SidebarMenuButton
      type="button"
      size="sm"
      isActive={active}
      aria-current={active ? "page" : undefined}
      title={file.path}
      onClick={() => onOpenFile(file.path)}
      className={cn(
        "h-7 gap-2 rounded-md px-2 text-xs text-sidebar-foreground/85",
        active && ACTIVE_FILE_CLASS
      )}
    >
      <FileTypeIcon language={file.language} />
      <span className="truncate">{file.name}</span>
      {open && !active && (
        <span
          aria-hidden="true"
          className="ms-auto size-1.5 rounded-full bg-primary/60"
        />
      )}
    </SidebarMenuButton>
  )
}

type CodeExplorerProps = {
  activeFileId: string | null
  expandedFolders: string[]
  openFiles: string[]
  onOpenFile: (path: string) => void
  onToggleFolder: (folder: string) => void
}

/** Read-only file tree for the virtual skills workspace. */
export function CodeExplorer({
  activeFileId,
  expandedFolders,
  openFiles,
  onOpenFile,
  onToggleFolder,
}: CodeExplorerProps) {
  return (
    <SidebarProvider
      style={{ "--sidebar-width": "100%" } as React.CSSProperties}
      className="h-full min-h-0 w-full"
    >
      <Sidebar
        collapsible="none"
        aria-label="Explorer"
        className="h-full w-full bg-sidebar"
      >
        <SidebarHeader className="gap-1 border-b border-sidebar-border px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Explorer
            </span>
            <Badge
              variant="secondary"
              className="h-4 rounded px-1.5 font-mono text-[9px] font-medium tracking-wide uppercase"
            >
              Read-only
            </Badge>
          </div>
          <div className="flex items-center gap-1.5">
            <FolderOpen aria-hidden="true" className="size-3.5 text-primary" />
            <span className="truncate text-xs font-medium">
              portfolio-skills
            </span>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup className="p-2">
            <SidebarGroupLabel className="h-7 px-2 font-mono text-[10px] tracking-[0.14em] uppercase">
              Workspace
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {WORKSPACE_TREE.folders.map((folder) => {
                  const expanded = expandedFolders.includes(folder.path)
                  const FolderIcon = expanded ? FolderOpen : Folder

                  return (
                    <SidebarMenuItem key={folder.path}>
                      <Collapsible
                        open={expanded}
                        onOpenChange={() => onToggleFolder(folder.path)}
                      >
                        <CollapsibleTrigger
                          render={
                            <SidebarMenuButton
                              type="button"
                              size="sm"
                              className="h-7 gap-1.5 rounded-md px-1.5 text-xs font-medium text-sidebar-foreground"
                            />
                          }
                        >
                          <ChevronRight
                            aria-hidden="true"
                            className={cn(
                              "size-3.5 transition-transform duration-150",
                              expanded && "rotate-90"
                            )}
                          />
                          <FolderIcon
                            aria-hidden="true"
                            className={cn(
                              "size-3.5",
                              expanded && "text-primary"
                            )}
                          />
                          <span className="truncate">{folder.name}</span>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub className="my-0.5">
                            {folder.files.map((file) => (
                              <SidebarMenuSubItem key={file.path}>
                                <ExplorerFileButton
                                  file={file}
                                  active={activeFileId === file.path}
                                  open={openFiles.includes(file.path)}
                                  onOpenFile={onOpenFile}
                                />
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </Collapsible>
                    </SidebarMenuItem>
                  )
                })}

                {WORKSPACE_TREE.rootFiles.map((file) => (
                  <SidebarMenuItem key={file.path}>
                    <ExplorerFileButton
                      file={file}
                      active={activeFileId === file.path}
                      open={openFiles.includes(file.path)}
                      onOpenFile={onOpenFile}
                    />
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}
