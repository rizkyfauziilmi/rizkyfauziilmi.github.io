import * as React from "react"
import { CalendarDays, Clock } from "lucide-react"

import {
  useClockNow,
  useDateFormat,
  useShowSeconds,
  useTimeFormat,
} from "@/hooks/use-clock"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { CalendarEventsPanel } from "@/features/top-bar/components/status/calendar-events-panel"
import {
  formatClockTime,
  formatSelectedDate,
  formatTriggerLabel,
  formatWeekdayName,
} from "@/lib/common/date"
import { dateKeyFromDate, groupEventsByDate } from "@/lib/events/events"
import { useEventsStore } from "@/store/events"
import { useSettingsStore } from "@/store/settings"

/** Calendar popover with a live clock and selectable date. */
export function CalendarMenu() {
  const timeFormat = useTimeFormat()
  const showSeconds = useShowSeconds()
  const dateFormat = useDateFormat()
  const now = new Date(useClockNow())
  const today = now
  const dayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`
  const [selected, setSelected] = React.useState<Date | null | undefined>(
    undefined
  )
  const selectedDay = selected === undefined ? today : (selected ?? undefined)
  const weekStartsOn = useSettingsStore((state) => state.weekStartsOn)
  const showEventIndicators = useSettingsStore(
    (state) => state.showEventIndicators
  )
  const events = useEventsStore((state) => state.events)
  const eventsByDate = React.useMemo(() => groupEventsByDate(events), [events])
  const selectedDateKey = selectedDay ? dateKeyFromDate(selectedDay) : null
  const dayEvents = selectedDateKey
    ? (eventsByDate.get(selectedDateKey) ?? [])
    : []

  const currentTime = formatClockTime(now, timeFormat, {
    seconds: showSeconds,
  })
  const triggerLabel = formatTriggerLabel(
    now,
    timeFormat,
    dateFormat,
    showSeconds
  )
  const selectedLabel = selectedDay
    ? formatSelectedDate(selectedDay, dateFormat)
    : "No date selected"

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="trigger"
            size="xs"
            shape="rounded"
            aria-label="Open calendar"
            className="-ml-2"
          />
        }
      >
        {triggerLabel}
      </PopoverTrigger>
      <PopoverContent
        variant="panel"
        align="start"
        sideOffset={16}
        className="w-[868px] max-w-[calc(100vw-1rem)]"
      >
        <PopoverTitle className="sr-only">Calendar</PopoverTitle>
        <Card variant="panel" className="w-full gap-0">
          <CardContent className="flex flex-col gap-3">
            <Item className="p-0">
              <ItemMedia className="size-10 rounded-full bg-tile [&_svg]:size-5">
                <Clock className="text-muted-foreground" />
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0">
                <ItemTitle className="text-base font-medium">
                  {currentTime}
                </ItemTitle>
                <ItemDescription className="truncate text-sm">
                  {selectedLabel}
                </ItemDescription>
              </ItemContent>
            </Item>

            <Separator />

            <div className="grid gap-4 sm:h-[420px] sm:grid-cols-[minmax(0,1fr)_1px_448px]">
              <Calendar
                key={dayKey}
                mode="single"
                selected={selectedDay}
                onSelect={(date) => setSelected(date ?? null)}
                weekStartsOn={weekStartsOn}
                modifiers={
                  showEventIndicators
                    ? {
                        hasEvents: (date) =>
                          eventsByDate.has(dateKeyFromDate(date)),
                      }
                    : undefined
                }
                defaultMonth={today}
                showOutsideDays
                variant="accent"
                className="w-full p-0 text-xs [--cell-size:--spacing(8)]"
                classNames={{
                  root: "w-full",
                  months: "relative flex w-full flex-col gap-4",
                  month: "flex w-full flex-col gap-3",
                  week: "mt-1 flex w-full",
                }}
                formatters={{ formatWeekdayName }}
              />

              <Separator orientation="vertical" className="hidden sm:block" />

              <div className="flex min-w-0 flex-col gap-3 sm:min-h-0">
                <h3 className="shrink-0 text-sm font-semibold">Events</h3>
                {selectedDateKey ? (
                  <CalendarEventsPanel
                    key={selectedDateKey}
                    date={selectedDateKey}
                    events={dayEvents}
                    timeFormat={timeFormat}
                    dateFormat={dateFormat}
                  />
                ) : (
                  <Empty className="gap-3 p-4">
                    <EmptyHeader className="gap-2">
                      <EmptyMedia
                        variant="icon"
                        className="size-10 rounded-full"
                      >
                        <CalendarDays className="size-5" />
                      </EmptyMedia>
                      <EmptyTitle className="text-sm">Select a day</EmptyTitle>
                      <EmptyDescription className="text-xs leading-relaxed">
                        Select a day to view its events.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  )
}
