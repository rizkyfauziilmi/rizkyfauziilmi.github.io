// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { useClockNow, useRealNow, useTimeFormat } from "@/hooks/use-clock"
import { useCountdown } from "@/hooks/use-countdown"
import { formatClockTime } from "@/lib/common/date"
import { useClockStore } from "@/store/clock"

function ClockProbe() {
  const now = useClockNow()
  const format = useTimeFormat()
  return (
    <p data-testid="clock">
      {now}|{format}|{formatClockTime(new Date(now), format, { seconds: true })}
    </p>
  )
}

function RealProbe() {
  return <p data-testid="real">{useRealNow()}</p>
}

function CountdownProbe({ target }: { target: number }) {
  return <p data-testid="countdown">{useCountdown(target)}</p>
}

describe("shared OS clock hooks", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("shares one real-time ticker across clock consumers and countdowns", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 9, 5, 7))
    const start = Date.now()

    const { unmount } = render(
      <>
        <ClockProbe />
        <CountdownProbe target={start + 5_000} />
      </>
    )

    expect(screen.getByTestId("clock")).toHaveTextContent(
      `${start}|24h|09:05:07`
    )
    expect(screen.getByTestId("countdown")).toHaveTextContent("5000")
    expect(vi.getTimerCount()).toBe(1)

    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(screen.getByTestId("clock")).toHaveTextContent(
      `${start + 1_000}|24h|09:05:08`
    )
    expect(screen.getByTestId("countdown")).toHaveTextContent("4000")

    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it("updates format and manual offsets immediately without shifting real-time durations", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 9, 5, 7, 0))
    const start = Date.now()
    const target = new Date(2026, 5, 15, 15, 30, 0)

    render(
      <>
        <ClockProbe />
        <RealProbe />
        <CountdownProbe target={start + 5_000} />
      </>
    )

    act(() => {
      useClockStore.getState().setTimeFormat("12h")
    })
    expect(screen.getByTestId("clock")).toHaveTextContent(
      `${start}|12h|9:05:07 AM`
    )

    act(() => {
      useClockStore.getState().setManualTime(target)
    })
    expect(screen.getByTestId("clock")).toHaveTextContent(
      `${target.getTime()}|12h|3:30:00 PM`
    )
    expect(screen.getByTestId("real")).toHaveTextContent(String(start))
    expect(screen.getByTestId("countdown")).toHaveTextContent("5000")

    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(screen.getByTestId("clock")).toHaveTextContent(
      `${target.getTime() + 1_000}|12h|3:30:01 PM`
    )
    expect(screen.getByTestId("real")).toHaveTextContent(String(start + 1_000))
    expect(screen.getByTestId("countdown")).toHaveTextContent("4000")

    act(() => {
      useClockStore.getState().setAutomaticTime()
    })
    expect(screen.getByTestId("clock")).toHaveTextContent(
      `${start + 1_000}|12h|9:05:08 AM`
    )
    expect(screen.getByTestId("countdown")).toHaveTextContent("4000")
  })
})
