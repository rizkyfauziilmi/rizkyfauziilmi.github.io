import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CalendarDays, Pencil, Plus, Trash2, Upload } from "lucide-react"
import { Controller, useForm } from "react-hook-form"

import { DateField } from "@/components/date-field"
import { TimeField } from "@/components/time-field"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { formatClockTime, formatDate } from "@/lib/common/date"
import {
  calendarEventDraftSchema,
  dateFromDateKey,
  type CalendarEvent,
  type CalendarEventDraft,
} from "@/lib/events/events"
import { createIcsCalendarSource } from "@/lib/events/ics"
import type { TimeFormat } from "@/lib/system/os-clock"
import { useEventsStore } from "@/store/events"
import { useSettingsStore } from "@/store/settings"

function createEmptyDraft(
  date: string,
  defaults: {
    timed: boolean
    startTime: string
    endTime: string
  }
): CalendarEventDraft {
  return {
    title: "",
    date,
    endDate: date,
    startTime: defaults.timed ? defaults.startTime : null,
    endTime: defaults.timed ? defaults.endTime : null,
    note: "",
  }
}

function formatEventTime(event: CalendarEvent, timeFormat: TimeFormat) {
  if (!event.startTime) return "All day"
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number)
    return formatClockTime(new Date(2000, 0, 1, hours, minutes), timeFormat)
  }
  const start = formatTime(event.startTime)
  return event.endTime ? `${start} – ${formatTime(event.endTime)}` : start
}

function formatEventCount(count: number) {
  return `${count} ${count === 1 ? "event" : "events"}`
}

function formatEventDateRange(event: CalendarEvent, dateFormat: string) {
  if (event.endDate === event.date) return null
  return `${formatDate(dateFromDateKey(event.date), dateFormat)} – ${formatDate(
    dateFromDateKey(event.endDate),
    dateFormat
  )}`
}

/** Inline list and editor for events on the selected calendar day. */
export function CalendarEventsPanel({
  date,
  events,
  timeFormat,
  dateFormat,
}: {
  date: string
  events: CalendarEvent[]
  timeFormat: TimeFormat
  dateFormat: string
}) {
  const addEvent = useEventsStore((state) => state.addEvent)
  const updateEvent = useEventsStore((state) => state.updateEvent)
  const importEvents = useEventsStore((state) => state.importEvents)
  const deleteEvent = useEventsStore((state) => state.deleteEvent)
  const defaultEventTimed = useSettingsStore((state) => state.defaultEventTimed)
  const defaultEventStartTime = useSettingsStore(
    (state) => state.defaultEventStartTime
  )
  const defaultEventEndTime = useSettingsStore(
    (state) => state.defaultEventEndTime
  )
  const eventDefaults = {
    timed: defaultEventTimed,
    startTime: defaultEventStartTime,
    endTime: defaultEventEndTime,
  }
  const fieldId = React.useId()
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const mountedRef = React.useRef(true)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [importing, setImporting] = React.useState(false)
  const [importMessage, setImportMessage] = React.useState<string | null>(null)
  const [importError, setImportError] = React.useState<string | null>(null)
  const form = useForm<CalendarEventDraft>({
    resolver: zodResolver(calendarEventDraftSchema),
    defaultValues: createEmptyDraft(date, eventDefaults),
  })

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const openCreate = () => {
    setEditingId(null)
    form.reset(createEmptyDraft(date, eventDefaults))
    setFormOpen(true)
  }

  const openEdit = (event: CalendarEvent) => {
    setEditingId(event.id)
    form.reset({
      title: event.title,
      date: event.date,
      endDate: event.endDate,
      startTime: event.startTime,
      endTime: event.endTime,
      note: event.note,
    })
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    form.reset(createEmptyDraft(date, eventDefaults))
  }

  const handleSubmit = (values: CalendarEventDraft) => {
    const result = editingId ? updateEvent(editingId, values) : addEvent(values)
    if (!result.ok) {
      form.setError("root", { message: result.error })
      return
    }
    closeForm()
  }

  const handleImportFile = async (
    fileEvent: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = fileEvent.target.files?.[0]
    fileEvent.target.value = ""
    if (!file) return
    setImportMessage(null)
    setImportError(null)
    setImporting(true)
    try {
      const parsed = createIcsCalendarSource(file.name).parse(await file.text())
      if (!mountedRef.current) return
      if (!parsed.ok) {
        setImportError(parsed.error)
        return
      }
      const result = importEvents(parsed.events)
      if (!result.ok) {
        setImportError(result.error)
        return
      }
      const parts: string[] = []
      if (result.imported > 0) {
        parts.push(`Imported ${formatEventCount(result.imported)}`)
      }
      if (result.updated > 0) {
        parts.push(`Updated ${formatEventCount(result.updated)}`)
      }
      if (parsed.rejected.length > 0) {
        parts.push(`Rejected ${formatEventCount(parsed.rejected.length)}`)
      }
      setImportMessage(`${parts.join(", ")}.`)
    } catch {
      if (mountedRef.current)
        setImportError("Could not read the selected file.")
    } finally {
      if (mountedRef.current) setImporting(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {formOpen ? (
        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <Card size="sm" className="shrink-0">
            <CardHeader>
              <CardTitle>{editingId ? "Edit event" : "New event"}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup className="gap-2">
                <Controller
                  name="title"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid} className="gap-1">
                      <FieldLabel
                        htmlFor={`${fieldId}-title`}
                        className="text-xs"
                      >
                        Title
                      </FieldLabel>
                      <Input
                        {...field}
                        id={`${fieldId}-title`}
                        maxLength={120}
                        placeholder="Event title"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid
                            ? `${fieldId}-title-error`
                            : undefined
                        }
                      />
                      {fieldState.invalid ? (
                        <FieldError
                          id={`${fieldId}-title-error`}
                          errors={[fieldState.error]}
                          className="text-xs"
                        />
                      ) : null}
                    </Field>
                  )}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Controller
                    name="date"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        className="gap-1"
                      >
                        <DateField
                          id={`${fieldId}-date`}
                          label="Start date"
                          value={field.value}
                          dateFormat={dateFormat}
                          onChange={field.onChange}
                          invalid={fieldState.invalid}
                          aria-describedby={
                            fieldState.invalid
                              ? `${fieldId}-date-error`
                              : undefined
                          }
                        />
                        {fieldState.invalid ? (
                          <FieldError
                            id={`${fieldId}-date-error`}
                            errors={[fieldState.error]}
                            className="text-xs"
                          />
                        ) : null}
                      </Field>
                    )}
                  />
                  <Controller
                    name="endDate"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        className="gap-1"
                      >
                        <DateField
                          id={`${fieldId}-endDate`}
                          label="End date"
                          value={field.value}
                          dateFormat={dateFormat}
                          onChange={field.onChange}
                          invalid={fieldState.invalid}
                          aria-describedby={
                            fieldState.invalid
                              ? `${fieldId}-endDate-error`
                              : undefined
                          }
                        />
                        {fieldState.invalid ? (
                          <FieldError
                            id={`${fieldId}-endDate-error`}
                            errors={[fieldState.error]}
                            className="text-xs"
                          />
                        ) : null}
                      </Field>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Controller
                    name="startTime"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        className="gap-1"
                      >
                        <TimeField
                          id={`${fieldId}-start`}
                          label="Start"
                          value={field.value ?? ""}
                          timeFormat={timeFormat}
                          clearable
                          placeholder="All day"
                          onChange={(value) => field.onChange(value || null)}
                          invalid={fieldState.invalid}
                          aria-describedby={
                            fieldState.invalid
                              ? `${fieldId}-start-error`
                              : undefined
                          }
                        />
                        {fieldState.invalid ? (
                          <FieldError
                            id={`${fieldId}-start-error`}
                            errors={[fieldState.error]}
                            className="text-xs"
                          />
                        ) : null}
                      </Field>
                    )}
                  />
                  <Controller
                    name="endTime"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        className="gap-1"
                      >
                        <TimeField
                          id={`${fieldId}-end`}
                          label="End"
                          value={field.value ?? ""}
                          timeFormat={timeFormat}
                          clearable
                          placeholder="Optional"
                          onChange={(value) => field.onChange(value || null)}
                          invalid={fieldState.invalid}
                          aria-describedby={
                            fieldState.invalid
                              ? `${fieldId}-end-error`
                              : undefined
                          }
                        />
                        {fieldState.invalid ? (
                          <FieldError
                            id={`${fieldId}-end-error`}
                            errors={[fieldState.error]}
                            className="text-xs"
                          />
                        ) : null}
                      </Field>
                    )}
                  />
                </div>
                <Controller
                  name="note"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid} className="gap-1">
                      <FieldLabel
                        htmlFor={`${fieldId}-note`}
                        className="text-xs"
                      >
                        Note
                      </FieldLabel>
                      <Textarea
                        {...field}
                        id={`${fieldId}-note`}
                        maxLength={500}
                        placeholder="Optional details"
                        className="min-h-12 text-xs"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid
                            ? `${fieldId}-note-error`
                            : undefined
                        }
                      />
                      {fieldState.invalid ? (
                        <FieldError
                          id={`${fieldId}-note-error`}
                          errors={[fieldState.error]}
                          className="text-xs"
                        />
                      ) : null}
                    </Field>
                  )}
                />
              </FieldGroup>
              {form.formState.errors.root ? (
                <FieldError className="mt-2 text-xs">
                  {form.formState.errors.root.message}
                </FieldError>
              ) : null}
            </CardContent>
            <CardFooter className="gap-1">
              <Button type="submit" size="xs">
                {editingId ? "Save" : "Add"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={closeForm}
              >
                Cancel
              </Button>
            </CardFooter>
          </Card>
        </form>
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="w-fit"
            onClick={openCreate}
          >
            <Plus aria-hidden="true" />
            Add event
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="w-fit"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload aria-hidden="true" />
            {importing ? "Importing…" : "Import ICS"}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            className="hidden"
            aria-label="Import ICS file"
            onChange={handleImportFile}
          />
        </div>
      )}

      {importError ? (
        <FieldError className="text-xs">{importError}</FieldError>
      ) : null}
      {importMessage ? (
        <FieldDescription role="status" className="text-xs">
          {importMessage}
        </FieldDescription>
      ) : null}

      <ScrollArea className="h-64 min-h-0 sm:h-auto sm:flex-1">
        {events.length === 0 && !formOpen ? (
          <Empty className="h-full gap-3 p-4">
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
        ) : (
          <ItemGroup className="gap-1.5 pr-2">
            {events.map((event) => {
              const dateRange = formatEventDateRange(event, dateFormat)
              return (
                <Item
                  key={event.id}
                  variant="outline"
                  size="xs"
                  className="items-start p-2"
                >
                  <ItemContent className="min-w-0 gap-0.5">
                    <ItemTitle className="truncate text-xs font-medium">
                      {event.title}
                    </ItemTitle>
                    {dateRange ? (
                      <ItemDescription className="text-[0.7rem]">
                        {dateRange}
                      </ItemDescription>
                    ) : null}
                    <ItemDescription className="text-[0.7rem]">
                      {formatEventTime(event, timeFormat)}
                    </ItemDescription>
                    {event.note ? (
                      <ItemDescription className="line-clamp-2 text-[0.7rem]">
                        {event.note}
                      </ItemDescription>
                    ) : null}
                  </ItemContent>
                  <ItemActions className="shrink-0 gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Edit ${event.title}`}
                      onClick={() => openEdit(event)}
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Delete ${event.title}`}
                      onClick={() => deleteEvent(event.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </ItemActions>
                </Item>
              )
            })}
          </ItemGroup>
        )}
      </ScrollArea>
    </div>
  )
}
