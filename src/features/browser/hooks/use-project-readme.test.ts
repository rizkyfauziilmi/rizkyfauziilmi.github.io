// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

import { useProjectReadme } from "@/features/browser/hooks/use-project-readme"
import { fetchProjectReadme } from "@/features/browser/lib/readme"

vi.mock("@/features/browser/lib/readme", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/browser/lib/readme")>()
  return {
    ...actual,
    fetchProjectReadme: vi.fn(),
  }
})

const mockedFetch = vi.mocked(fetchProjectReadme)

describe("useProjectReadme", () => {
  beforeEach(() => {
    mockedFetch.mockReset()
  })

  it("is unavailable without a repo and does not fetch", () => {
    const { result } = renderHook(() => useProjectReadme(undefined))

    expect(result.current).toEqual({ status: "unavailable" })
    expect(mockedFetch).not.toHaveBeenCalled()
  })

  it("loads a README, ignoring stale results and aborting on unmount", async () => {
    let resolveFirst!: (value: string | null) => void
    let resolveSecond!: (value: string | null) => void
    const first = new Promise<string | null>((resolve) => {
      resolveFirst = resolve
    })
    const second = new Promise<string | null>((resolve) => {
      resolveSecond = resolve
    })
    mockedFetch.mockReturnValueOnce(first).mockReturnValueOnce(second)

    const { result, rerender, unmount } = renderHook(
      ({ repo }: { repo: string | undefined }) => useProjectReadme(repo),
      { initialProps: { repo: "owner/first" } }
    )

    expect(result.current).toEqual({ status: "loading" })
    expect(mockedFetch).toHaveBeenCalledWith(
      "owner/first",
      expect.any(AbortSignal)
    )
    const firstSignal = mockedFetch.mock.calls[0]?.[1]

    rerender({ repo: "owner/second" })
    expect(result.current).toEqual({ status: "loading" })
    expect(firstSignal?.aborted).toBe(true)

    await act(async () => {
      resolveFirst("# First")
      await first
    })
    expect(result.current).toEqual({ status: "loading" })

    await act(async () => {
      resolveSecond("# Second")
      await second
    })
    expect(result.current).toEqual({
      status: "ready",
      markdown: "# Second",
    })

    unmount()
    expect(mockedFetch.mock.calls[1]?.[1]?.aborted).toBe(true)
  })

  it("treats empty markdown and rejected fetches as unavailable", async () => {
    mockedFetch.mockResolvedValueOnce(null)
    const first = renderHook(() => useProjectReadme("owner/empty"))
    await act(async () => {})
    expect(first.result.current).toEqual({ status: "unavailable" })
    first.unmount()

    mockedFetch.mockRejectedValueOnce(new Error("boom"))
    const second = renderHook(() => useProjectReadme("owner/fail"))
    await act(async () => {})
    expect(second.result.current).toEqual({ status: "unavailable" })
  })

  it("ignores a fetch rejection after unmount", async () => {
    let rejectFetch!: (reason: Error) => void
    const pending = new Promise<string | null>((_, reject) => {
      rejectFetch = reject
    })
    mockedFetch.mockReturnValueOnce(pending)
    const { unmount } = renderHook(() => useProjectReadme("owner/late"))

    unmount()
    rejectFetch(new Error("late"))
    await act(async () => {
      await pending.catch(() => undefined)
    })
    expect(mockedFetch).toHaveBeenCalledTimes(1)
  })
})
