import {
  DEFAULT_FETCH_TIMEOUT_MS,
  FetchError,
  fetchArrayBuffer,
  fetchJson,
  fetchText,
} from "@/lib/http/fetch"

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFetch(
  handler: (request: Request, init?: RequestInit) => Promise<Response>
) {
  const fetchMock = vi.fn(handler)
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

describe("shared fetch helpers", () => {
  it("fetches text through ky with custom headers and returns the body", async () => {
    const fetchMock = stubFetch(async () => new Response("hello"))

    await expect(
      fetchText("https://example.test/text", {
        headers: { Accept: "text/plain" },
      })
    ).resolves.toBe("hello")

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const request = fetchMock.mock.calls[0]?.[0]
    expect(request).toBeInstanceOf(Request)
    expect(request?.url).toBe("https://example.test/text")
    expect(request?.headers.get("accept")).toBe("text/plain")
    expect(request?.signal).toBeInstanceOf(AbortSignal)
    expect(DEFAULT_FETCH_TIMEOUT_MS).toBe(10_000)
  })

  it("fetches binary bodies as ArrayBuffer and rejects existing aborts", async () => {
    stubFetch(async () => new Response(new Uint8Array([1, 2, 3])))
    const buffer = await fetchArrayBuffer("https://example.test/file.pdf")
    expect([...new Uint8Array(buffer)]).toEqual([1, 2, 3])

    const controller = new AbortController()
    controller.abort()
    await expect(
      fetchArrayBuffer("https://example.test/file.pdf", {
        signal: controller.signal,
      })
    ).rejects.toMatchObject({ kind: "abort" })

    stubFetch(async () => {
      throw new Error("offline")
    })
    await expect(
      fetchArrayBuffer("https://example.test/file.pdf")
    ).rejects.toMatchObject({ kind: "network" })
  })

  it("parses JSON responses and raises parse errors for invalid JSON", async () => {
    stubFetch(async () => new Response('{"ok":true}'))
    await expect(
      fetchJson<{ ok: boolean }>("https://example.test/json")
    ).resolves.toEqual({ ok: true })

    stubFetch(async () => new Response("not-json"))
    await expect(fetchJson("https://example.test/json")).rejects.toMatchObject({
      name: "FetchError",
      kind: "parse",
    })
  })

  it("rejects HTTP errors with their status and does not retry", async () => {
    const fetchMock = stubFetch(
      async () => new Response("server error", { status: 500 })
    )

    const error = await fetchText("https://example.test/failure").catch(
      (reason: unknown) => reason
    )
    expect(error).toBeInstanceOf(FetchError)
    expect(error).toMatchObject({ kind: "http", status: 500 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("classifies network failures, aborts, and unreadable response bodies", async () => {
    stubFetch(async () => {
      throw new Error("offline")
    })
    const controller = new AbortController()
    await expect(
      fetchText("https://example.test/network", {
        signal: controller.signal,
      })
    ).rejects.toMatchObject({ kind: "network" })

    stubFetch(async () => {
      throw new DOMException("aborted", "AbortError")
    })
    await expect(
      fetchText("https://example.test/abort-error")
    ).rejects.toMatchObject({ kind: "abort" })

    const failedResponse = new Response("hello")
    vi.spyOn(failedResponse, "text").mockRejectedValue(
      new Error("stream failed")
    )
    stubFetch(async () => failedResponse)
    await expect(fetchText("https://example.test/body")).rejects.toMatchObject({
      kind: "network",
    })
  })

  it("rejects immediately when the caller signal is already aborted", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const controller = new AbortController()
    controller.abort()

    await expect(
      fetchText("https://example.test/aborted", { signal: controller.signal })
    ).rejects.toMatchObject({ kind: "abort" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("aborts in-flight requests when the caller signal aborts", async () => {
    let requestSignal: AbortSignal | undefined
    const fetchMock = stubFetch(
      (request) =>
        new Promise<Response>((_resolve, reject) => {
          requestSignal = request.signal
          request.signal.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          )
        })
    )
    const controller = new AbortController()
    const pending = fetchText("https://example.test/abort", {
      signal: controller.signal,
    })
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    controller.abort()
    await expect(pending).rejects.toMatchObject({ kind: "abort" })
    expect(requestSignal?.aborted).toBe(true)
  })

  it("classifies timed-out requests separately from caller aborts", async () => {
    let requestSignal: AbortSignal | undefined
    const fetchMock = stubFetch(
      (request) =>
        new Promise<Response>((_resolve, reject) => {
          requestSignal = request.signal
          request.signal.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          )
        })
    )

    await expect(
      fetchText("https://example.test/timeout", { timeoutMs: 5 })
    ).rejects.toMatchObject({ kind: "timeout" })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(requestSignal?.aborted).toBe(true)
  })
})
