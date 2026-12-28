import * as React from "react"
import { FileText, Trash2 } from "lucide-react"

import { TimeField } from "@/components/time-field"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useTimeFormat } from "@/hooks/use-clock"
import { parseClockTime } from "@/lib/system/schedule"
import { useEventsStore } from "@/store/events"
import { useSettingsStore, type WeekStartsOn } from "@/store/settings"

const WEEK_START_OPTIONS: Array<{ value: WeekStartsOn; label: string }> = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
]

function formatEventCount(count: number) {
  return `${count} ${count === 1 ? "event" : "events"}`
}

function WeekStartSettings() {
  const weekStartsOn = useSettingsStore((state) => state.weekStartsOn)
  const setWeekStartsOn = useSettingsStore((state) => state.setWeekStartsOn)

  return (
    <SettingsSection
      id="calendar-week-start"
      title="Start of week"
      description="Choose the first weekday column in calendar grids and date pickers."
    >
      <ToggleGroup
        aria-label="Start of week"
        value={[String(weekStartsOn)]}
        onValueChange={(values) => {
          const next = values[0]
          if (next === "0" || next === "1") {
            setWeekStartsOn(Number(next) as WeekStartsOn)
          }
        }}
        className="w-fit flex-wrap gap-1.5"
      >
        {WEEK_START_OPTIONS.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={String(option.value)}
            variant="outline"
            size="sm"
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </SettingsSection>
  )
}

function EventIndicatorSettings() {
  const showEventIndicators = useSettingsStore(
    (state) => state.showEventIndicators
  )
  const setShowEventIndicators = useSettingsStore(
    (state) => state.setShowEventIndicators
  )

  return (
    <SettingsSection
      id="calendar-event-indicators"
      title="Event indicators"
      description="Mark dates with events using a dot in the calendar grid."
      action={
        <Switch
          checked={showEventIndicators}
          onCheckedChange={setShowEventIndicators}
          aria-label="Show event indicators"
        />
      }
    >
      <p className="text-xs text-muted-foreground">
        When off, events still appear in the selected day list.
      </p>
    </SettingsSection>
  )
}

function DefaultEventSettings() {
  const timeFormat = useTimeFormat()
  const defaultEventTimed = useSettingsStore((state) => state.defaultEventTimed)
  const defaultEventStartTime = useSettingsStore(
    (state) => state.defaultEventStartTime
  )
  const defaultEventEndTime = useSettingsStore(
    (state) => state.defaultEventEndTime
  )
  const setDefaultEventTimed = useSettingsStore(
    (state) => state.setDefaultEventTimed
  )
  const setDefaultEventTimes = useSettingsStore(
    (state) => state.setDefaultEventTimes
  )
  const [startDraft, setStartDraft] = React.useState(defaultEventStartTime)
  const [endDraft, setEndDraft] = React.useState(defaultEventEndTime)
  const startMinutes = parseClockTime(startDraft)
  const endMinutes = parseClockTime(endDraft)
  const timesValid =
    startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
  const errorId = "calendar-default-time-error"

  const updateDraft = (nextStart: string, nextEnd: string) => {
    setStartDraft(nextStart)
    setEndDraft(nextEnd)
    setDefaultEventTimes(nextStart, nextEnd)
  }

  return (
    <SettingsSection
      id="calendar-new-event-defaults"
      title="New event defaults"
      description="Choose the default time used when creating a local event."
    >
      <ToggleGroup
        aria-label="Default event time"
        value={[defaultEventTimed ? "timed" : "all-day"]}
        onValueChange={(values) => {
          const next = values[0]
          if (next === "timed" || next === "all-day") {
            setDefaultEventTimed(next === "timed")
          }
        }}
        className="w-fit flex-wrap gap-1.5"
      >
        <ToggleGroupItem
          value="all-day"
          variant="outline"
          size="sm"
          className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          All day
        </ToggleGroupItem>
        <ToggleGroupItem
          value="timed"
          variant="outline"
          size="sm"
          className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          Timed
        </ToggleGroupItem>
      </ToggleGroup>

      {defaultEventTimed ? (
        <div className="flex flex-col gap-2">
          <div className="grid gap-3 @md:grid-cols-2">
            <TimeField
              id="settings-default-event-start"
              label="Default start"
              value={startDraft}
              timeFormat={timeFormat}
              invalid={!timesValid}
              aria-describedby={!timesValid ? errorId : undefined}
              onChange={(value) => updateDraft(value, endDraft)}
            />
            <TimeField
              id="settings-default-event-end"
              label="Default end"
              value={endDraft}
              timeFormat={timeFormat}
              invalid={!timesValid}
              aria-describedby={!timesValid ? errorId : undefined}
              onChange={(value) => updateDraft(startDraft, value)}
            />
          </div>
          {!timesValid ? (
            <p id={errorId} role="alert" className="text-xs text-destructive">
              End time must be after start time.
            </p>
          ) : null}
        </div>
      ) : null}
    </SettingsSection>
  )
}

function ImportedSourceItem({
  sourceId,
  count,
}: {
  sourceId: string
  count: number
}) {
  const removeEventsBySource = useEventsStore(
    (state) => state.removeEventsBySource
  )
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const countLabel = formatEventCount(count)

  return (
    <>
      <Item variant="outline" size="sm">
        <ItemMedia variant="icon">
          <FileText aria-hidden="true" />
        </ItemMedia>
        <ItemContent className="min-w-0">
          <ItemTitle className="max-w-full truncate">{sourceId}</ItemTitle>
          <ItemDescription>{countLabel}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${sourceId}`}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </ItemActions>
      </Item>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove imported calendar?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {countLabel} imported from &ldquo;{sourceId}&rdquo;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                removeEventsBySource(sourceId)
                setConfirmOpen(false)
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function ImportedCalendarsSettings() {
  const events = useEventsStore((state) => state.events)
  const sources = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const event of events) {
      if (event.source === "ics" && event.sourceId) {
        counts.set(event.sourceId, (counts.get(event.sourceId) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [events])

  return (
    <SettingsSection
      id="calendar-imported"
      title="Imported calendars"
      description="ICS files imported from the calendar popover. Removing a calendar deletes its imported events."
    >
      {sources.length === 0 ? (
        <Empty className="p-4">
          <EmptyHeader className="gap-1">
            <EmptyMedia variant="icon">
              <FileText aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle className="text-sm">No imported calendars</EmptyTitle>
            <EmptyDescription className="text-xs">
              Import an .ics file from the calendar to see it here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="gap-2">
          {sources.map(([sourceId, count]) => (
            <ImportedSourceItem
              key={sourceId}
              sourceId={sourceId}
              count={count}
            />
          ))}
        </ItemGroup>
      )}
    </SettingsSection>
  )
}

function EventDataSettings() {
  const events = useEventsStore((state) => state.events)
  const clearEvents = useEventsStore((state) => state.clearEvents)
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const count = events.length

  return (
    <SettingsSection
      id="calendar-event-data"
      title="Event data"
      description="Remove all local and imported calendar events from this browser."
    >
      <p className="text-xs text-muted-foreground">
        {count === 0
          ? "No events stored."
          : `${formatEventCount(count)} stored.`}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        disabled={count === 0}
        onClick={() => setConfirmOpen(true)}
      >
        Clear all events
      </Button>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all events?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes all {formatEventCount(count)} from this browser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                clearEvents()
                setConfirmOpen(false)
              }}
            >
              Clear all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsSection>
  )
}

/** Settings page for calendar display, new-event defaults, and stored events. */
export function CalendarPage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">Calendar</h1>
          <p className="text-sm text-muted-foreground">
            Choose how calendar days and events look and manage imported data.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <WeekStartSettings />
          <EventIndicatorSettings />
          <DefaultEventSettings />
          <ImportedCalendarsSettings />
          <EventDataSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
