// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { useSolarSummary } from "@/features/settings/hooks/use-solar-summary"
import type { NightLightLocation } from "@/lib/system/night-light"
import { getSolarTimes } from "@/lib/system/solar"
import { useClockStore } from "@/store/clock"

vi.mock("@/lib/system/solar", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/system/solar")>()
  return {
    ...actual,
    getSolarTimes: vi.fn(),
  }
})

const getSolarTimesMock = vi.mocked(getSolarTimes)

function SummaryHost({ location }: { location: NightLightLocation | null }) {
  const summary = useSolarSummary(location)
  return <p>{summary ?? "No summary"}</p>
}

describe("useSolarSummary", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0))
    getSolarTimesMock.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("renders nothing without a location", () => {
    render(<SummaryHost location={null} />)
    expect(screen.getByText("No summary")).toBeInTheDocument()
    expect(getSolarTimesMock).not.toHaveBeenCalled()
  })

  it("formats today's solar times and refreshes every minute", () => {
    getSolarTimesMock.mockReturnValue({
      sunrise: new Date(2026, 0, 1, 5, 7),
      sunset: new Date(2026, 0, 1, 18, 45),
    })

    const { rerender } = render(
      <SummaryHost location={{ latitude: 0, longitude: 0 }} />
    )
    expect(screen.getByText("Sunset 18:45 · Sunrise 05:07")).toBeInTheDocument()
    expect(getSolarTimesMock).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(getSolarTimesMock).toHaveBeenCalledTimes(2)

    rerender(<SummaryHost location={{ latitude: 10, longitude: 20 }} />)
    expect(getSolarTimesMock).toHaveBeenLastCalledWith(expect.any(Date), 10, 20)
  })

  it("reformats and re-evaluates when time format or manual date changes", () => {
    getSolarTimesMock.mockImplementation((date) => ({
      sunrise: new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        5,
        7
      ),
      sunset: new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        18,
        45
      ),
    }))

    render(<SummaryHost location={{ latitude: 0, longitude: 0 }} />)
    expect(screen.getByText("Sunset 18:45 · Sunrise 05:07")).toBeInTheDocument()

    act(() => {
      useClockStore.getState().setTimeFormat("12h")
    })
    expect(
      screen.getByText("Sunset 6:45 PM · Sunrise 5:07 AM")
    ).toBeInTheDocument()

    act(() => {
      useClockStore.getState().setManualTime(new Date(2026, 0, 2, 12, 0))
    })
    expect(getSolarTimesMock).toHaveBeenLastCalledWith(
      new Date(2026, 0, 2, 12, 0),
      0,
      0
    )
  })

  it("shows an unavailable message when the sun does not rise or set", () => {
    getSolarTimesMock.mockReturnValue(null)

    const { unmount } = render(
      <SummaryHost location={{ latitude: 80, longitude: 0 }} />
    )
    expect(
      screen.getByText(
        "Sunrise and sunset are unavailable today at this location."
      )
    ).toBeInTheDocument()

    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
