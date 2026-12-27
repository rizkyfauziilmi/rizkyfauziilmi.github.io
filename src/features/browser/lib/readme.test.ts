import {
  fetchProjectReadme,
  getReadmeUrl,
  README_ORIGIN,
  resolveReadmeUrl,
} from "@/features/browser/lib/readme"

const REPO = "rizkyfauziilmi/nida"

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("getReadmeUrl", () => {
  it("builds the raw GitHub README URL", () => {
    expect(getReadmeUrl(REPO)).toBe(
      "https://raw.githubusercontent.com/rizkyfauziilmi/nida/HEAD/README.md"
    )
  })
})

describe("resolveReadmeUrl", () => {
  it("keeps hash links ready for in-page scrolling", () => {
    expect(resolveReadmeUrl("#requirements", REPO)).toBe("#requirements")
  })

  it("resolves relative paths against the repo root", () => {
    expect(resolveReadmeUrl("docs/screenshot.png", REPO)).toBe(
      `${README_ORIGIN}/${REPO}/HEAD/docs/screenshot.png`
    )
    expect(resolveReadmeUrl("./LICENSE", REPO)).toBe(
      `${README_ORIGIN}/${REPO}/HEAD/LICENSE`
    )
  })

  it("keeps allowed absolute URLs and rejects unsafe schemes", () => {
    expect(resolveReadmeUrl("https://tauri.app", REPO)).toBe(
      "https://tauri.app/"
    )
    expect(resolveReadmeUrl("mailto:hi@example.com", REPO)).toBe(
      "mailto:hi@example.com"
    )
    expect(resolveReadmeUrl("javascript:alert(1)", REPO)).toBe("")
    expect(resolveReadmeUrl("data:image/png;base64,abc", REPO)).toBe("")
    expect(resolveReadmeUrl("  ", REPO)).toBe("")
  })

  it("rejects malformed absolute and relative URLs", () => {
    expect(resolveReadmeUrl("http://[", REPO)).toBe("")
    expect(resolveReadmeUrl("//[", REPO)).toBe("")
  })
})

describe("fetchProjectReadme", () => {
  it("fetches and trims the README", async () => {
    const fetchMock = vi.fn<(input: Request) => Promise<Response>>(
      async () => new Response("  # Nida\n")
    )
    vi.stubGlobal("fetch", fetchMock)
    const controller = new AbortController()

    await expect(fetchProjectReadme(REPO, controller.signal)).resolves.toBe(
      "# Nida"
    )
    const request = fetchMock.mock.calls[0]?.[0]
    expect(request).toBeInstanceOf(Request)
    expect(request?.url).toBe(getReadmeUrl(REPO))
    expect(request?.signal).toBeInstanceOf(AbortSignal)
    expect(controller.signal.aborted).toBe(false)
  })

  it("returns null for missing, empty, or failed responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Not found", { status: 404 }))
    )
    await expect(fetchProjectReadme(REPO)).resolves.toBeNull()

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("  \n "))
    )
    await expect(fetchProjectReadme(REPO)).resolves.toBeNull()

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down")
      })
    )
    await expect(fetchProjectReadme(REPO)).resolves.toBeNull()
  })
})
