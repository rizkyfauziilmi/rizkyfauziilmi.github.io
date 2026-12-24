import * as React from "react"
import { ListFilter, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { Label } from "@/components/ui/label"
import { TechIcon } from "@/features/browser/components/project/tech-icon"
import type { SiteFilterOptions, SiteFilters } from "@/lib/browser/browser"

type ProjectFiltersProps = {
  options: SiteFilterOptions
  filters: SiteFilters
  onChange: (filters: SiteFilters) => void
}

type FilterComboboxProps = {
  label: string
  options: string[]
  values: string[]
  onChange: (values: string[]) => void
  showIcon?: boolean
}

function FilterCombobox({
  label,
  options,
  values,
  onChange,
  showIcon = false,
}: FilterComboboxProps) {
  const anchor = useComboboxAnchor()
  const inputId = React.useId()

  return (
    <Combobox items={options} multiple value={values} onValueChange={onChange}>
      <ComboboxChips
        ref={anchor}
        className="max-h-28 w-full overflow-y-auto sm:w-56"
      >
        <Label
          htmlFor={inputId}
          className="flex items-center gap-1.5 pl-0.5 text-xs font-medium text-muted-foreground"
        >
          <ListFilter className="size-3 shrink-0" />
          {label}
        </Label>
        <ComboboxValue>
          {values.map((value) => (
            <ComboboxChip key={value} className="gap-1.5">
              {showIcon && <TechIcon name={value} />}
              <span>{value}</span>
            </ComboboxChip>
          ))}
        </ComboboxValue>
        <ComboboxChipsInput
          id={inputId}
          placeholder="Add"
          aria-label={`Filter by ${label.toLowerCase()}`}
        />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>No {label.toLowerCase()} found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {showIcon && <TechIcon name={item} />}
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/** Multi-select theme/stack filter comboboxes with a clear action. */
export function ProjectFilters({
  options,
  filters,
  onChange,
}: ProjectFiltersProps) {
  const activeCount = filters.themes.length + filters.stacks.length

  return (
    <div className="mt-3 flex flex-wrap items-start gap-2">
      <FilterCombobox
        label="Theme"
        options={options.themes}
        values={filters.themes}
        onChange={(themes) => onChange({ ...filters, themes })}
      />

      <FilterCombobox
        label="Stack"
        options={options.stacks}
        values={filters.stacks}
        onChange={(stacks) => onChange({ ...filters, stacks })}
        showIcon
      />

      {activeCount > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          shape="circle"
          onClick={() => onChange({ themes: [], stacks: [] })}
        >
          <X />
          Clear filters
        </Button>
      )}
    </div>
  )
}
