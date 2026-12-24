import * as React from "react"
import { CalendarDays, Clock } from "lucide-react"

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
import {
  formatSelectedDate,
  formatTime,
  formatTriggerLabel,
  formatWeekdayName,
} from "@/lib/common/date"

/** Calendar popover with a live clock and selectable date. */
export function CalendarMenu() {
  const [today] = React.useState(() => new Date())
  const [now, setNow] = React.useState(today)
  const [selected, setSelected] = React.useState<Date | undefined>(today)

  React.useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const currentTime = formatTime(now)
  const triggerLabel = formatTriggerLabel(now)
  const selectedLabel = selected
    ? formatSelectedDate(selected)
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
        className="w-[560px] max-w-[calc(100vw-1rem)]"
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

            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_1px_200px]">
              <Calendar
                mode="single"
                selected={selected}
                onSelect={setSelected}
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

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">Events</h3>
                <Empty className="gap-3 p-4">
                  <EmptyHeader className="gap-2">
                    <EmptyMedia variant="icon" className="size-10 rounded-full">
                      <CalendarDays className="size-5" />
                    </EmptyMedia>
                    <EmptyTitle className="text-sm">No events</EmptyTitle>
                    <EmptyDescription className="text-xs leading-relaxed">
                      You have no events scheduled for this day.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </div>
            </div>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  )
}
