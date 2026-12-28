import * as React from "react"
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { Textarea } from "@/components/ui/textarea"
import { formatClockTime } from "@/lib/common/date"
import type { CalendarEvent } from "@/lib/events/events"
import type { TimeFormat } from "@/lib/system/os-clock"
import { useEventsStore } from "@/store/events"

type EventDraftFields = {
  title: string
  startTime: string
  endTime: string
  note: string
}

const EMPTY_DRAFT: EventDraftFields = {
  title: "",
  startTime: "",
  endTime: "",
  note: "",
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

/** Inline list and editor for events on the selected calendar day. */
export function CalendarEventsPanel({
  date,
  events,
  timeFormat,
}: {
  date: string
  events: CalendarEvent[]
  timeFormat: TimeFormat
}) {
  const addEvent = useEventsStore((state) => state.addEvent)
  const updateEvent = useEventsStore((state) => state.updateEvent)
  const deleteEvent = useEventsStore((state) => state.deleteEvent)
  const fieldId = React.useId()
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [fields, setFields] = React.useState<EventDraftFields>(EMPTY_DRAFT)
  const [error, setError] = React.useState<string | null>(null)

  const openCreate = () => {
    setEditingId(null)
    setFields(EMPTY_DRAFT)
    setError(null)
    setFormOpen(true)
  }

  const openEdit = (event: CalendarEvent) => {
    setEditingId(event.id)
    setFields({
      title: event.title,
      startTime: event.startTime ?? "",
      endTime: event.endTime ?? "",
      note: event.note,
    })
    setError(null)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setError(null)
  }

  const handleSubmit = (submitEvent: React.FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault()
    const draft = {
      title: fields.title,
      date,
      startTime: fields.startTime || null,
      endTime: fields.endTime || null,
      note: fields.note,
    }
    const result = editingId ? updateEvent(editingId, draft) : addEvent(draft)
    if (!result.ok) {
      setError(result.error)
      return
    }
    closeForm()
  }

  return (
    <div className="flex flex-col gap-2">
      {formOpen ? (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-2"
        >
          <FieldGroup className="gap-2">
            <Field className="gap-1">
              <FieldLabel htmlFor={`${fieldId}-title`} className="text-xs">
                Title
              </FieldLabel>
              <Input
                id={`${fieldId}-title`}
                value={fields.title}
                maxLength={120}
                placeholder="Event title"
                onChange={(event) =>
                  setFields((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field className="gap-1">
                <FieldLabel htmlFor={`${fieldId}-start`} className="text-xs">
                  Start
                </FieldLabel>
                <Input
                  id={`${fieldId}-start`}
                  type="time"
                  value={fields.startTime}
                  onChange={(event) =>
                    setFields((current) => ({
                      ...current,
                      startTime: event.target.value,
                    }))
                  }
                />
              </Field>
              <Field className="gap-1">
                <FieldLabel htmlFor={`${fieldId}-end`} className="text-xs">
                  End
                </FieldLabel>
                <Input
                  id={`${fieldId}-end`}
                  type="time"
                  value={fields.endTime}
                  onChange={(event) =>
                    setFields((current) => ({
                      ...current,
                      endTime: event.target.value,
                    }))
                  }
                />
              </Field>
            </div>
            <Field className="gap-1">
              <FieldLabel htmlFor={`${fieldId}-note`} className="text-xs">
                Note
              </FieldLabel>
              <Textarea
                id={`${fieldId}-note`}
                value={fields.note}
                maxLength={500}
                placeholder="Optional details"
                className="min-h-12 text-xs"
                onChange={(event) =>
                  setFields((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
              />
            </Field>
          </FieldGroup>
          {error ? <FieldError className="text-xs">{error}</FieldError> : null}
          <div className="flex items-center gap-1">
            <Button type="submit" size="xs">
              {editingId ? "Save" : "Add"}
            </Button>
            <Button type="button" variant="ghost" size="xs" onClick={closeForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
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
      )}

      {events.length === 0 && !formOpen ? (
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
      ) : (
        <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
          {events.map((event) => (
            <li key={event.id}>
              <Item size="xs" className="items-start p-1.5">
                <ItemContent className="min-w-0 gap-0.5">
                  <ItemTitle className="truncate text-xs font-medium">
                    {event.title}
                  </ItemTitle>
                  <ItemDescription className="text-[0.7rem]">
                    {formatEventTime(event, timeFormat)}
                  </ItemDescription>
                  {event.note ? (
                    <ItemDescription className="line-clamp-2 text-[0.7rem]">
                      {event.note}
                    </ItemDescription>
                  ) : null}
                </ItemContent>
                <div className="flex shrink-0 items-center gap-0.5">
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
                </div>
              </Item>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
