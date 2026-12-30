import { File, Folder, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { FsNode } from "@/lib/filesystem/types"
import { cn } from "@/lib/utils"
import type { FinderViewMode } from "@/store/finder"

type FinderItemProps = {
  node: FsNode
  selected: boolean
  layout: FinderViewMode
  onSelect: () => void
  onOpen: () => void
  onWrite: (action: string) => void
}

function FinderItem({
  node,
  selected,
  layout,
  onSelect,
  onOpen,
  onWrite,
}: FinderItemProps) {
  const Icon = node.kind === "directory" ? Folder : File

  return (
    <div role="listitem" className="min-w-0">
      <ContextMenu
        onOpenChange={(open) => {
          if (open) onSelect()
        }}
      >
        <ContextMenuTrigger className="min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="auto"
            aria-label={node.name}
            aria-current={selected ? "true" : undefined}
            onClick={onSelect}
            onDoubleClick={onOpen}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                onOpen()
              }
            }}
            className={cn(
              "h-auto w-full font-normal",
              layout === "grid"
                ? "flex-col gap-1.5 rounded-lg px-2 py-3 text-center whitespace-normal"
                : "flex-row justify-start gap-2 rounded-md px-2 py-1.5 text-left",
              selected
                ? "bg-primary/10 text-primary hover:bg-primary/15"
                : "text-foreground hover:bg-muted/60"
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "shrink-0",
                layout === "grid" ? "size-8" : "size-4",
                node.kind === "directory"
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            />
            <span
              className={cn(
                "min-w-0 truncate text-xs",
                layout === "grid" ? "max-w-full" : "flex-1"
              )}
            >
              {node.name}
            </span>
            {layout === "list" && node.kind === "file" && (
              <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                {node.format}
              </span>
            )}
          </Button>
        </ContextMenuTrigger>
        <ContextMenuContent positionerClassName="z-[250]">
          <ContextMenuItem onClick={onOpen}>Open</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => onWrite(`Rename ${node.name}`)}>
            Rename
          </ContextMenuItem>
          <ContextMenuItem
            variant="destructive"
            onClick={() => onWrite(`Delete ${node.name}`)}
          >
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  )
}

type FinderContentProps = {
  nodes: FsNode[]
  selected: string | null
  layout: FinderViewMode
  onSelect: (path: string) => void
  onOpen: (node: FsNode) => void
  onWrite: (action: string) => void
  isTrash?: boolean
}

/** Folder contents in grid or list layout with read-only context actions. */
export function FinderContent({
  nodes,
  selected,
  layout,
  onSelect,
  onOpen,
  onWrite,
  isTrash = false,
}: FinderContentProps) {
  if (isTrash) {
    return (
      <ScrollArea className="h-full">
        <Empty className="h-full rounded-none border-0">
          <EmptyMedia variant="icon">
            <Trash2 aria-hidden="true" />
          </EmptyMedia>
          <EmptyHeader>
            <EmptyTitle>Trash is empty</EmptyTitle>
            <EmptyDescription>
              Files cannot be deleted or moved to Trash because this workspace
              is read-only.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </ScrollArea>
    )
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger className="min-h-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          {nodes.length === 0 ? (
            <Empty className="h-full rounded-none border-0">
              <EmptyMedia variant="icon">
                <Folder aria-hidden="true" />
              </EmptyMedia>
              <EmptyHeader>
                <EmptyTitle>This folder is empty</EmptyTitle>
                <EmptyDescription>
                  Nothing to browse here in the read-only file system.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div
              role="list"
              aria-label="Folder contents"
              className={cn(
                layout === "grid"
                  ? "grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 p-3"
                  : "flex flex-col gap-1 p-2"
              )}
            >
              {nodes.map((node) => (
                <FinderItem
                  key={node.path}
                  node={node}
                  selected={selected === node.path}
                  layout={layout}
                  onSelect={() => onSelect(node.path)}
                  onOpen={() => onOpen(node)}
                  onWrite={onWrite}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </ContextMenuTrigger>
      <ContextMenuContent positionerClassName="z-[250]">
        <ContextMenuItem onClick={() => onWrite("New folder")}>
          New folder
        </ContextMenuItem>
        <ContextMenuItem onClick={() => onWrite("New file")}>
          New file
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
