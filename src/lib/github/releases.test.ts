import {
  clearGithubReleasesCache,
  fetchGithubReleases,
  GITHUB_RELEASES_PAGE_URL,
  GITHUB_RELEASES_URL,
  parseGithubReleases,
  RELEASE_CACHE_TTL_MS,
  resolveReleaseUrl,
} from "@/lib/github/releases"

const mocks = vi.hoisted(() => ({ fetchJson: vi.fn() }))

vi.mock("@/lib/http/fetch", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/http/fetch")>()
  return { ...actual, fetchJson: mocks.fetchJson }
})

const API_HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
}

function apiRelease(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    tag_name: "v1.0.0",
    name: "v1.0.0",
    body: "Release notes",
    published_at: "2026-12-27T02:38:44Z",
    html_url: "https://github.com/owner/repo/releases/tag/v1.0.0",
    prerelease: false,
    draft: false,
    ...overrides,
  }
}

beforeEach(() => {
  clearGithubReleasesCache()
  mocks.fetchJson.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("release endpoints", () => {
  it("targets the repository releases API and releases page", () => {
    expect(GITHUB_RELEASES_URL).toBe(
      "https://api.github.com/repos/rizkyfauziilmi/rizkyfauziilmi.github.io/releases?per_page=10"
    )
    expect(GITHUB_RELEASES_PAGE_URL).toBe(
      "https://github.com/rizkyfauziilmi/rizkyfauziilmi.github.io/releases"
    )
  })
})

describe("parseGithubReleases", () => {
  it("normalizes releases, drops drafts and malformed entries, and sorts newest first", () => {
    const releases = parseGithubReleases([
      apiRelease({ id: 1, tag_name: "v1.0.0" }),
      apiRelease({
        id: 2,
        tag_name: "v1.1.0-beta.1",
        published_at: "2027-01-01T00:00:00Z",
        prerelease: true,
      }),
      apiRelease({ id: 3, draft: true }),
      apiRelease({ id: 4, html_url: "not-a-url" }),
      apiRelease({ id: 5, tag_name: "" }),
      "garbage",
      apiRelease({
        id: 6,
        tag_name: "v-fallback",
        name: null,
        body: null,
        published_at: null,
        prerelease: undefined,
        draft: undefined,
      }),
      apiRelease({
        id: 7,
        tag_name: "v-invalid-date",
        published_at: "not-a-date",
      }),
    ])

    expect(releases.map((release) => release.id)).toEqual([2, 1, 6, 7])
    expect(releases[0]).toMatchObject({
      tagName: "v1.1.0-beta.1",
      prerelease: true,
    })
    expect(releases[2]).toEqual({
      id: 6,
      tagName: "v-fallback",
      name: null,
      body: "",
      publishedAt: null,
      htmlUrl: "https://github.com/owner/repo/releases/tag/v1.0.0",
      prerelease: false,
    })
  })

  it("rejects non-array payloads", () => {
    expect(() => parseGithubReleases({ message: "not found" })).toThrow(
      "Invalid GitHub releases payload"
    )
  })
})

describe("fetchGithubReleases", () => {
  it("fetches with GitHub headers, reuses the cache, and supports forced refreshes", async () => {
    const now = new Date("2026-12-27T00:00:00Z").getTime()
    vi.useFakeTimers()
    vi.setSystemTime(now)
    mocks.fetchJson.mockResolvedValue([apiRelease()])
    const controller = new AbortController()

    const first = await fetchGithubReleases({ signal: controller.signal })
    expect(mocks.fetchJson).toHaveBeenCalledWith(GITHUB_RELEASES_URL, {
      signal: controller.signal,
      headers: API_HEADERS,
    })

    const cached = await fetchGithubReleases()
    expect(cached).toBe(first)
    expect(mocks.fetchJson).toHaveBeenCalledTimes(1)

    vi.setSystemTime(now + RELEASE_CACHE_TTL_MS)
    await fetchGithubReleases()
    expect(mocks.fetchJson).toHaveBeenCalledTimes(2)

    await fetchGithubReleases({ force: true })
    expect(mocks.fetchJson).toHaveBeenCalledTimes(3)
  })

  it("does not cache failed requests", async () => {
    mocks.fetchJson
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce([])

    await expect(fetchGithubReleases()).rejects.toThrow("network down")
    await expect(fetchGithubReleases()).resolves.toEqual([])
    expect(mocks.fetchJson).toHaveBeenCalledTimes(2)
  })
})

describe("resolveReleaseUrl", () => {
  const releaseUrl = "https://github.com/owner/repo/releases/tag/v1.0.0"

  it("preserves anchors and resolves relative links against the release page", () => {
    expect(resolveReleaseUrl("  #notes  ", releaseUrl)).toBe("#notes")
    expect(resolveReleaseUrl("", releaseUrl)).toBe("")
    expect(resolveReleaseUrl("docs/changes.md", releaseUrl)).toBe(
      "https://github.com/owner/repo/releases/tag/docs/changes.md"
    )
  })

  it("keeps allowed absolute URLs and rejects unsafe or malformed URLs", () => {
    expect(resolveReleaseUrl("https://example.com/notes", releaseUrl)).toBe(
      "https://example.com/notes"
    )
    expect(resolveReleaseUrl("http://example.com/notes", releaseUrl)).toBe(
      "http://example.com/notes"
    )
    expect(resolveReleaseUrl("mailto:hi@example.com", releaseUrl)).toBe(
      "mailto:hi@example.com"
    )
    expect(resolveReleaseUrl("javascript:alert(1)", releaseUrl)).toBe("")
    expect(resolveReleaseUrl("data:text/html,hi", releaseUrl)).toBe("")
    expect(resolveReleaseUrl("http://[", releaseUrl)).toBe("")
  })
})
