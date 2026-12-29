// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { FlappyGame } from "@/features/games/components/arcade/flappy-game"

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

describe("FlappyGame", () => {
  it("starts, flaps, pauses, resumes, restarts, and ignores guarded keys", () => {
    const raf = stubAnimationFrames()
    render(<FlappyGame />)
    const card = screen.getByLabelText("Sky Hopper mini game")
    const board = screen.getByRole("img", { name: /Sky Hopper board/ })
    expect(card).toHaveFocus()

    expect(screen.getByText(/Press Start, then flap/)).toBeInTheDocument()
    expect(screen.getByText("Score 0")).toBeInTheDocument()
    expect(screen.getByText("Best 0")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Start" }))
    expect(card).toHaveFocus()
    expect(screen.getByText(/Flying/)).toBeInTheDocument()
    expect(raf.request).toHaveBeenCalled()

    const start = performance.now()
    act(() => {
      raf.runNext(start + 16)
    })

    fireEvent.keyDown(card, { key: " " })
    fireEvent.keyDown(card, { key: "ArrowUp" })
    fireEvent.keyDown(card, { key: "w" })
    fireEvent.keyDown(card, { key: " ", ctrlKey: true })
    fireEvent.keyDown(card, { key: "ArrowUp", metaKey: true })
    fireEvent.keyDown(card, { key: "ArrowUp", altKey: true })
    const input = document.createElement("input")
    card.appendChild(input)
    fireEvent.keyDown(input, { key: " " })
    card.removeChild(input)

    const pauseButton = screen.getByRole("button", { name: "Pause" })
    fireEvent.keyDown(pauseButton, { key: " " })
    expect(screen.getByText(/Flying/)).toBeInTheDocument()

    fireEvent.keyDown(card, { key: "x" })
    expect(screen.getByText(/Flying/)).toBeInTheDocument()
    fireEvent.keyDown(card, { key: "p" })
    expect(screen.getByText(/Paused/)).toBeInTheDocument()
    expect(raf.cancel).toHaveBeenCalled()
    fireEvent.keyDown(card, { key: "p" })
    expect(screen.getByText(/Flying/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    fireEvent.click(screen.getByRole("button", { name: "Resume" }))
    expect(screen.getByText(/Flying/)).toBeInTheDocument()

    fireEvent.pointerDown(board)
    expect(card).toHaveFocus()
    fireEvent.pointerDown(screen.getByRole("button", { name: "Pause" }))
    expect(screen.getByText(/Flying/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Restart" }))
    expect(card).toHaveFocus()
    expect(screen.getByText(/Press Start, then flap/)).toBeInTheDocument()

    fireEvent.keyDown(card, { key: " " })
    expect(screen.getByText(/Flying/)).toBeInTheDocument()
  })

  it("ends on collision and can play again from the button", () => {
    const raf = stubAnimationFrames()
    render(<FlappyGame />)
    const card = screen.getByLabelText("Sky Hopper mini game")

    fireEvent.click(screen.getByRole("button", { name: "Start" }))
    const start = performance.now()
    act(() => {
      for (let frame = 1; frame <= 120; frame += 1) {
        raf.runNext(start + frame * 16)
      }
    })
    expect(screen.getByText(/Run over/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Play again" }))
    expect(screen.getByText(/Flying/)).toBeInTheDocument()
    fireEvent.keyDown(card, { key: "p" })
    expect(screen.getByText(/Paused/)).toBeInTheDocument()
    fireEvent.pointerDown(screen.getByRole("img", { name: /Sky Hopper board/ }))
    expect(screen.getByText(/Paused/)).toBeInTheDocument()
  })
})
