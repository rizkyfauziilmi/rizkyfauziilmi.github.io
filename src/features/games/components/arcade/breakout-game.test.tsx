// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { BreakoutGame } from "@/features/games/components/arcade/breakout-game"

function stubAnimationFrames() {
  const callbacks = new Map<number, FrameRequestCallback>()
  let nextId = 1
  const request = vi.fn((callback: FrameRequestCallback) => {
    const id = nextId
    nextId += 1
    callbacks.set(id, callback)
    return id
  })
  const cancel = vi.fn((id: number) => {
    callbacks.delete(id)
  })
  vi.stubGlobal("requestAnimationFrame", request)
  vi.stubGlobal("cancelAnimationFrame", cancel)
  return {
    request,
    cancel,
    runNext(now: number) {
      const pending = [...callbacks.entries()]
      callbacks.clear()
      for (const [, callback] of pending) callback(now)
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("BreakoutGame", () => {
  it("starts, animates, pauses, resumes, and restarts", () => {
    const raf = stubAnimationFrames()
    render(<BreakoutGame />)
    const card = screen.getByLabelText("Brick Basher mini game")
    expect(card).toHaveFocus()

    expect(
      screen.getByText(/Press Start, then move the paddle/)
    ).toBeInTheDocument()
    expect(screen.getByText("Score 0")).toBeInTheDocument()
    expect(screen.getByText("Lives 3")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Start" }))
    expect(card).toHaveFocus()
    expect(screen.getByText(/Running/)).toBeInTheDocument()
    expect(raf.request).toHaveBeenCalled()

    const start = performance.now()
    act(() => {
      raf.runNext(start + 16)
    })
    expect(raf.request.mock.calls.length).toBeGreaterThan(1)

    fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    expect(screen.getByText(/Paused/)).toBeInTheDocument()
    expect(raf.cancel).toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Resume" }))
    expect(screen.getByText(/Running/)).toBeInTheDocument()

    fireEvent.keyDown(card, { key: "p" })
    expect(screen.getByText(/Paused/)).toBeInTheDocument()

    fireEvent.keyDown(card, { key: " " })
    expect(screen.getByText(/Running/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Restart" }))
    expect(card).toHaveFocus()
    expect(
      screen.getByText(/Press Start, then move the paddle/)
    ).toBeInTheDocument()
  })

  it("moves the paddle with keys, pointer, and ignores guarded inputs", () => {
    stubAnimationFrames()
    render(<BreakoutGame />)
    const card = screen.getByLabelText("Brick Basher mini game")
    const board = screen.getByRole("img", { name: /Brick Basher board/ })

    fireEvent.keyDown(card, { key: "ArrowLeft" })
    fireEvent.keyDown(card, { key: "a" })
    fireEvent.keyDown(card, { key: "ArrowRight" })
    fireEvent.keyDown(card, { key: "d" })
    fireEvent.keyDown(card, { key: "ArrowLeft", ctrlKey: true })
    fireEvent.keyDown(card, { key: "ArrowLeft", metaKey: true })
    fireEvent.keyDown(card, { key: "ArrowLeft", altKey: true })

    const input = document.createElement("input")
    card.appendChild(input)
    fireEvent.keyDown(input, { key: "ArrowLeft" })
    fireEvent.keyDown(input, { key: "p" })
    card.removeChild(input)

    const button = screen.getByRole("button", { name: "Start" })
    fireEvent.keyDown(button, { key: "p" })
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument()

    vi.spyOn(board, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      right: 480,
      bottom: 320,
      width: 480,
      height: 320,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
    fireEvent.pointerMove(board, { clientX: 120 })
    fireEvent.pointerDown(board, { clientX: 120, pointerId: 1 })
    expect(card).toHaveFocus()

    vi.spyOn(board, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
    fireEvent.pointerMove(board, { clientX: 120 })
  })
})
