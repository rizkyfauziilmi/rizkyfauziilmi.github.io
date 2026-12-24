// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"

import { useHighlightedCode } from "@/features/code/hooks/use-highlighted-code"

const highlighterMock = vi.hoisted(() => ({
  loadHighlighter: vi.fn(),
}))

vi.mock("@/features/code/components/highlighter", () => ({
  loadHighlighter: highlighterMock.loadHighlighter,
}))

function createFakeHighlighter() {
  return {
    highlight: vi.fn((code: string, state?: string) => ({
      lines: code.split("\n").map((line) => `${state ?? ""}${line}`),
      state: `${state ?? ""}${code}|`,
    })),
  }
}

describe("useHighlightedCode", () => {
  beforeEach(() => {
    highlighterMock.loadHighlighter.mockReset()
  })

  it("falls back to plain lines and strips a trailing newline", async () => {
    highlighterMock.loadHighlighter.mockResolvedValue(null)

    const { result } = renderHook(() =>
      useHighlightedCode("one\ntwo\n", "unknown")
    )

    expect(result.current).toEqual(["one", "two"])
    await waitFor(() =>
      expect(highlighterMock.loadHighlighter).toHaveBeenCalledWith("unknown")
    )
    expect(result.current).toEqual(["one", "two"])
  })

  it("highlights complete lines incrementally and resets when code changes", async () => {
    const highlighter = createFakeHighlighter()
    highlighterMock.loadHighlighter.mockResolvedValue(highlighter)

    const { result, rerender } = renderHook(
      ({ value, language }) => useHighlightedCode(value, language),
      {
        initialProps: { value: "alpha\nbeta", language: "typescript" },
      }
    )

    expect(result.current).toEqual(["alpha", "beta"])
    await waitFor(() =>
      expect(highlighter.highlight).toHaveBeenCalledWith("beta", "alpha|")
    )
    expect(result.current).toEqual(["alpha", "alpha|beta"])

    rerender({ value: "alpha\nbeta\ngamma", language: "typescript" })
    expect(result.current).toEqual(["alpha", "alpha|beta", "alpha|beta|gamma"])

    rerender({ value: "zeta\nalpha", language: "typescript" })
    expect(result.current).toEqual(["zeta", "zeta|alpha"])

    rerender({ value: "zeta\nalpha\nomega", language: "typescript" })
    expect(result.current).toEqual(["zeta", "zeta|alpha", "zeta|alpha|omega"])
  })

  it("ignores rejected loads and late results after unmount", async () => {
    highlighterMock.loadHighlighter.mockRejectedValueOnce(new Error("boom"))
    const first = renderHook(() => useHighlightedCode("x", "json"))

    await act(async () => {
      await Promise.resolve()
    })
    expect(first.result.current).toEqual(["x"])
    first.unmount()

    let resolveLoad: ((value: unknown) => void) | undefined
    highlighterMock.loadHighlighter.mockImplementationOnce(
      () => new Promise((resolve) => (resolveLoad = resolve))
    )
    const second = renderHook(() => useHighlightedCode("y", "yaml"))
    expect(second.result.current).toEqual(["y"])
    second.unmount()

    resolveLoad?.(createFakeHighlighter())
    await act(async () => {
      await Promise.resolve()
    })
  })
})
