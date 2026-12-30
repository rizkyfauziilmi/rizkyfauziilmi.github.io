import * as React from "react"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  FolderPlus,
  LayoutGrid,
  List,
  LockKeyhole,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { FinderViewMode } from "@/store/finder"

type Breadcrumb = {
  label: string
  path: string
}

function buildBreadcrumbs(path: string): Breadcrumb[] {
  const crumbs: Breadcrumb[] = [{ label: "/", path: "/" }]
  let current = ""
  for (const segment of path.split("/").filter(Boolean)) {
    current += `/${segment}`
    crumbs.push({ label: segment, path: current })
  }
  return crumbs
}

type FinderToolbarProps = {
  path: string
  draft: string
  error: string | null
  canBack: boolean
  canForward: boolean
  canUp: boolean
  suggestions: string[]
  viewMode: FinderViewMode
  inputRef: React.RefObject<HTMLInputElement | null>
  onDraftChange: (value: string) => void
  onSubmit: (value: string) => void
  onSelectSuggestion: (value: string) => void
  onNavigate: (path: string) => void
  onBack: () => void
  onForward: () => void
  onUp: () => void
  onViewModeChange: (mode: FinderViewMode) => void
  onWrite: (action: string) => void
  showWriteActions?: boolean
}

/** Navigation, breadcrumb, location bar, view switch, and read-only action bar. */
export function FinderToolbar({
  path,
  draft,
  error,
  canBack,
  canForward,
  canUp,
  suggestions,
  viewMode,
  inputRef,
  onDraftChange,
  onSubmit,
  onSelectSuggestion,
  onNavigate,
  onBack,
  onForward,
  onUp,
  onViewModeChange,
  onWrite,
  showWriteActions = true,
}: FinderToolbarProps) {
  const crumbs = buildBreadcrumbs(path)

  return (
    <header className="shrink-0 border-b border-border/70 bg-card/40">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Back"
            disabled={!canBack}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Forward"
            disabled={!canForward}
            onClick={onForward}
          >
            <ArrowRight aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Up"
            disabled={!canUp}
            onClick={onUp}
          >
            <ArrowUp aria-hidden="true" />
          </Button>
        </div>

        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {crumbs.map((crumb, index) => {
            const current = index === crumbs.length - 1
            return current ? (
              <span
                key={crumb.path}
                aria-current="page"
                className="truncate rounded-md px-2 py-1 font-mono text-xs font-medium"
              >
                {crumb.label}
              </span>
            ) : (
              <React.Fragment key={crumb.path}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={crumb.label === "/" ? "Root" : crumb.label}
                  className="shrink-0 font-mono text-xs"
                  onClick={() => onNavigate(crumb.path)}
                >
                  {crumb.label}
                </Button>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
              </React.Fragment>
            )
          })}
        </nav>

        <Badge
          variant="secondary"
          className="gap-1 rounded-md font-mono text-[10px] tracking-wide uppercase"
        >
          <LockKeyhole aria-hidden="true" />
          Read-only
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-3 pb-2">
        <form
          className="min-w-48 flex-1"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit(draft)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              onSubmit(draft)
            }
          }}
        >
          <Combobox
            items={suggestions}
            filter={null}
            inputValue={draft}
            onInputValueChange={onDraftChange}
            onValueChange={(value) => {
              if (typeof value === "string") onSelectSuggestion(value)
            }}
            value={draft}
          >
            <ComboboxInput
              ref={inputRef}
              aria-label="Location"
              placeholder="Enter an absolute, relative, or ~ path"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "finder-location-error" : undefined}
              showTrigger={false}
              className="w-full font-mono text-xs"
            />
            <ComboboxContent>
              <ComboboxEmpty>No matching paths</ComboboxEmpty>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    <span className="truncate font-mono text-xs">{item}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </form>

        <ToggleGroup
          aria-label="View mode"
          value={[viewMode]}
          onValueChange={(values) => {
            const next = values[0] as FinderViewMode | undefined
            if (next && next !== viewMode) onViewModeChange(next)
          }}
          className="gap-0.5"
        >
          <ToggleGroupItem
            value="grid"
            variant="outline"
            size="sm"
            aria-label="Grid view"
          >
            <LayoutGrid aria-hidden="true" />
          </ToggleGroupItem>
          <ToggleGroupItem
            value="list"
            variant="outline"
            size="sm"
            aria-label="List view"
          >
            <List aria-hidden="true" />
          </ToggleGroupItem>
        </ToggleGroup>

        {showWriteActions && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onWrite("New folder")}
          >
            <FolderPlus aria-hidden="true" />
            New folder
          </Button>
        )}
      </div>

      {error && (
        <p
          id="finder-location-error"
          role="alert"
          className="border-t border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs text-destructive"
        >
          {error}
        </p>
      )}
    </header>
  )
}
