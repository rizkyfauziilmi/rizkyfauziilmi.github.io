// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

import { useGithubReleases } from "@/features/settings/hooks/use-github-releases"
import type { GithubRelease } from "@/lib/github/releases"
import { FetchError } from "@/lib/http/fetch"

const mocks = vi.hoisted(() => ({ fetchGithubReleases: vi.fn() }))

vi.mock("@/lib/github/releases", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github/releases")>()
  return { ...actual, fetchGithubReleases: mocks.fetchGithubReleases }
})

const mockedFetch = mocks.fetchGithubReleases

const RELEASE: GithubRelease = {
  id: 1,
  tagName: "v1.0.0",
  name: "v1.0.0",
  body: "Notes",
  publishedAt: "2026-12-27T02:38:44Z",
  htmlUrl: "https://github.com/owner/repo/releases/tag/v1.0.0",
  prerelease: false,
}

beforeEach(() => {
  mockedFetch.mockReset()
})

describe("useGithubReleases", () => {
  it("loads releases and aborts the request on unmount", async () => {
    mockedFetch.mockResolvedValueOnce([RELEASE])
    const { result, unmount } = renderHook(() => useGithubReleases())

    expect(result.current.state).toEqual({ status: "loading" })
    expect(mockedFetch).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
      force: false,
    })
    const signal = mockedFetch.mock.calls[0]?.[0].signal

    await act(async () => {})
    expect(result.current.state).toEqual({
      status: "ready",
      releases: [RELEASE],
    })

    unmount()
    expect(signal?.aborted).toBe(true)
  })

  it("reports an empty state when no releases are published", async () => {
    mockedFetch.mockResolvedValueOnce([])
    const { result } = renderHook(() => useGithubReleases())

    await act(async () => {})
    expect(result.current.state).toEqual({ status: "empty" })
  })

  it("refreshes with forced fetches and ignores stale results", async () => {
    let resolveFirst!: (value: GithubRelease[]) => void
    let resolveSecond!: (value: GithubRelease[]) => void
    const first = new Promise<GithubRelease[]>((resolve) => {
      resolveFirst = resolve
    })
    const second = new Promise<GithubRelease[]>((resolve) => {
      resolveSecond = resolve
    })
    mockedFetch.mockReturnValueOnce(first).mockReturnValueOnce(second)
    const { result } = renderHook(() => useGithubReleases())

    act(() => {
      result.current.refresh()
    })
    expect(result.current.state).toEqual({ status: "loading" })
    expect(mockedFetch).toHaveBeenLastCalledWith({
      signal: expect.any(AbortSignal),
      force: true,
    })
    expect(mockedFetch.mock.calls[0]?.[0].signal.aborted).toBe(true)

    await act(async () => {
      resolveFirst([RELEASE])
      await first
    })
    expect(result.current.state).toEqual({ status: "loading" })

    await act(async () => {
      resolveSecond([])
      await second
    })
    expect(result.current.state).toEqual({ status: "empty" })
  })

  it("surfaces GitHub rate limits and classifies other failures generically", async () => {
    mockedFetch.mockRejectedValueOnce(
      new FetchError("rate limited", { kind: "http", status: 403 })
    )
    const rateLimited = renderHook(() => useGithubReleases())
    await act(async () => {})
    expect(rateLimited.result.current.state).toEqual({
      status: "error",
      message: "GitHub rate limit reached. Try again later.",
    })
    rateLimited.unmount()

    mockedFetch.mockRejectedValueOnce(
      new FetchError("server error", { kind: "http", status: 500 })
    )
    const serverError = renderHook(() => useGithubReleases())
    await act(async () => {})
    expect(serverError.result.current.state).toEqual({
      status: "error",
      message: "Could not load release notes from GitHub.",
    })
    serverError.unmount()

    mockedFetch.mockRejectedValueOnce(
      new FetchError("network error", { kind: "network" })
    )
    const networkError = renderHook(() => useGithubReleases())
    await act(async () => {})
    expect(networkError.result.current.state).toEqual({
      status: "error",
      message: "Could not load release notes from GitHub.",
    })
    networkError.unmount()

    mockedFetch.mockRejectedValueOnce(new Error("unexpected"))
    const unknownError = renderHook(() => useGithubReleases())
    await act(async () => {})
    expect(unknownError.result.current.state).toEqual({
      status: "error",
      message: "Could not load release notes from GitHub.",
    })
  })

  it("ignores results and rejections that settle after unmount", async () => {
    let resolveLate!: (value: GithubRelease[]) => void
    const pendingResolve = new Promise<GithubRelease[]>((resolve) => {
      resolveLate = resolve
    })
    mockedFetch.mockReturnValueOnce(pendingResolve)
    const resolved = renderHook(() => useGithubReleases())
    resolved.unmount()

    await act(async () => {
      resolveLate([RELEASE])
      await pendingResolve
    })

    let rejectLate!: (reason: Error) => void
    const pendingReject = new Promise<GithubRelease[]>((_, reject) => {
      rejectLate = reject
    })
    mockedFetch.mockReturnValueOnce(pendingReject)
    const rejected = renderHook(() => useGithubReleases())
    rejected.unmount()

    await act(async () => {
      rejectLate(new Error("late"))
      await pendingReject.catch(() => undefined)
    })
    expect(mockedFetch).toHaveBeenCalledTimes(2)
  })
})
