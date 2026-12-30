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

type FinderToolbarProps = {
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
  onBack: () => void
  onForward: () => void
  onUp: () => void
  onViewModeChange: (mode: FinderViewMode) => void
  onWrite: (action: string) => void
  showWriteActions?: boolean
}

/** Navigation, location bar, read-only badge, view switch, and write action. */
export function FinderToolbar({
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
  onBack,
  onForward,
  onUp,
  onViewModeChange,
  onWrite,
  showWriteActions = true,
}: FinderToolbarProps) {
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

        <Badge
          variant="secondary"
          className="gap-1 rounded-md font-mono text-[10px] tracking-wide uppercase"
        >
          <LockKeyhole aria-hidden="true" />
          Read-only
        </Badge>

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
