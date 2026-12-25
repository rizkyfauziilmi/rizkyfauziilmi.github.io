// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { useCountdown } from "@/hooks/use-countdown"

function Probe({ target }: { target: number | null }) {
  const remaining = useCountdown(target)
  return <p>{remaining === null ? "none" : String(remaining)}</p>
}

describe("useCountdown", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns null without starting a timer when there is no target", () => {
    vi.useFakeTimers()
    render(<Probe target={null} />)

    expect(screen.getByText("none")).toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(0)
  })

  it("updates remaining milliseconds, clamps at zero, and stops ticking", () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    const { rerender, unmount } = render(<Probe target={6_000} />)

    expect(screen.getByText("5000")).toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(1)

    act(() => {
      vi.advanceTimersByTime(1_250)
    })
    expect(screen.getByText("3750")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(screen.getByText("0")).toBeInTheDocument()

    rerender(<Probe target={null} />)
    expect(screen.getByText("none")).toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(0)
    unmount()
  })

  it("shares one clock timer across consumers and clears it after the last unmount", () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    const first = render(<Probe target={5_000} />)
    const second = render(<Probe target={7_000} />)

    expect(vi.getTimerCount()).toBe(1)
    expect(screen.getByText("4000")).toBeInTheDocument()
    expect(screen.getByText("6000")).toBeInTheDocument()

    first.unmount()
    expect(vi.getTimerCount()).toBe(1)

    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(screen.getByText("5750")).toBeInTheDocument()

    second.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
