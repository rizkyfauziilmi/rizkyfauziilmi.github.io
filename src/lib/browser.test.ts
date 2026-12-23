import { describe, expect, it } from "vitest"

import {
  buildSearchUrl,
  filterSites,
  getFilterOptions,
  getPageTitle,
  getSiteAddress,
  getTabTitle,
  highlightTerms,
  isBarrelRollQuery,
  KSE_HOME_URL,
  normalizeQuery,
  resolveBrowserInput,
  resolveBrowserUrl,
  searchSites,
} from "@/lib/browser"
import { PROJECT_SITES, SITES, SUGGESTED_QUERIES } from "@/lib/projects"

describe("KSE URLs", () => {
  it("normalizes queries and encodes search URLs", () => {
    expect(normalizeQuery("  quran   api  ")).toBe("quran api")
    expect(buildSearchUrl(" quran  api ")).toBe(
      "https://www.kse.com/search?q=quran%20api"
    )
    expect(buildSearchUrl("c++ & rust")).toBe(
      "https://www.kse.com/search?q=c%2B%2B%20%26%20rust"
    )
    expect(buildSearchUrl("   ")).toBe("https://www.kse.com/search")
  })

  it("resolves KSE home aliases to canonical home", () => {
    for (const url of [
      "https://www.kse.com",
      "https://kse.com/",
      "http://www.kse.com/",
      "https://www.kse.com/#top",
    ]) {
      expect(resolveBrowserUrl(url)).toEqual({
        url: KSE_HOME_URL,
        page: { kind: "home" },
      })
    }
  })

  it("resolves empty and whitespace searches to the full project index", () => {
    for (const url of [
      "https://www.kse.com/search",
      "https://www.kse.com/search?q=",
      "https://www.kse.com/search?q=%20%20",
    ]) {
      expect(resolveBrowserUrl(url)).toEqual({
        url: "https://www.kse.com/search",
        page: { kind: "search", query: "" },
      })
    }
  })

  it("resolves KSE search URLs with decoded, normalized queries", () => {
    expect(
      resolveBrowserUrl("https://kse.com/search/?q=%20quran+api%20")
    ).toEqual({
      url: "https://www.kse.com/search?q=quran%20api",
      page: { kind: "search", query: "quran api" },
    })
  })

  it("resolves declared project hosts", () => {
    for (const site of SITES) {
      const hostUrl = site.url.replace("https://", "http://")
      expect(resolveBrowserUrl(hostUrl)).toEqual({
        url: site.url,
        page: { kind: "site", site },
      })
      expect(resolveBrowserUrl(`${site.url}/`)).toEqual({
        url: site.url,
        page: { kind: "site", site },
      })
    }
    expect(resolveBrowserUrl("https://kyra.kse.com").page.kind).toBe("blocked")
  })

  it("blocks external hosts, unknown paths, ports, credentials, and other schemes", () => {
    const cases = [
      "https://example.com",
      "http://google.com/search?q=nida",
      "https://nida.kse.com/docs",
      "https://www.kse.com/unknown",
      "https://nida.kse.com:8443",
      "https://user:pass@nida.kse.com",
      "ftp://nida.kse.com",
      "javascript:alert(1)",
      "file:///etc/passwd",
      "data:text/html,<h1>hi</h1>",
      "not a url",
    ]

    for (const raw of cases) {
      const target = resolveBrowserUrl(raw)
      expect(target.page.kind).toBe("blocked")
      expect(target.url).toMatch(/^https:\/\/www\.kse\.com\/blocked\?url=/)
    }
  })

  it("round-trips blocked pages without double encoding", () => {
    const external = resolveBrowserUrl("https://example.com/path?x=1")
    expect(external).toEqual({
      url: "https://www.kse.com/blocked?url=https%3A%2F%2Fexample.com%2Fpath%3Fx%3D1",
      page: {
        kind: "blocked",
        attemptedUrl: "https://example.com/path?x=1",
      },
    })
    expect(resolveBrowserUrl(external.url)).toEqual(external)
    expect(resolveBrowserUrl("https://www.kse.com/blocked")).toEqual({
      url: "https://www.kse.com/blocked?url=",
      page: { kind: "blocked", attemptedUrl: "" },
    })
  })

  it("turns address bar input into search or navigation", () => {
    expect(resolveBrowserInput("   ")).toEqual({
      url: KSE_HOME_URL,
      page: { kind: "home" },
    })
    expect(resolveBrowserInput("  nida   prayer ")).toEqual({
      url: "https://www.kse.com/search?q=nida%20prayer",
      page: { kind: "search", query: "nida prayer" },
    })
    expect(resolveBrowserInput("kse.com")).toEqual({
      url: KSE_HOME_URL,
      page: { kind: "home" },
    })
    expect(resolveBrowserInput("nida.kse.com").page.kind).toBe("site")
    expect(resolveBrowserInput("https://nida.kse.com/").page.kind).toBe("site")
    expect(resolveBrowserInput("example.com").page.kind).toBe("blocked")
    expect(resolveBrowserInput("https://example.com").page.kind).toBe("blocked")
  })

  it("builds page titles and addresses", () => {
    expect(getPageTitle({ kind: "home" })).toBe("KSE — Kyra Search Engine")
    expect(getPageTitle({ kind: "search", query: "nida" })).toBe("nida — KSE")
    expect(getPageTitle({ kind: "search", query: "" })).toBe(
      "All projects — KSE"
    )
    expect(getPageTitle({ kind: "blocked", attemptedUrl: "" })).toBe(
      "Blocked — KSE"
    )
    expect(getPetTitleAfterNavigation()).toBe("Nida")
    expect(getTabTitle(buildSearchUrl("terasandi"))).toBe("terasandi — KSE")
    expect(getTabTitle(buildSearchUrl(""))).toBe("All projects — KSE")
    expect(getSiteAddress(PROJECT_SITES[0])).toBe("nida.kse.com")
    expect(getSiteAddress(PROJECT_SITES[5])).toBe("kyraos.kse.com")
  })

  it("detects the barrel roll query", () => {
    expect(isBarrelRollQuery("do a barrel roll")).toBe(true)
    expect(isBarrelRollQuery("  DO A BARREL ROLL?! ")).toBe(true)
    expect(isBarrelRollQuery("barrel roll")).toBe(false)
    expect(isBarrelRollQuery("do a barrel roll twice")).toBe(false)
  })
})

function getPetTitleAfterNavigation() {
  const target = resolveBrowserUrl("https://nida.kse.com")
  return getPageTitle(target.page)
}

describe("KSE search", () => {
  it("ranks matching projects and includes themes", () => {
    expect(searchSites("nida")[0].id).toBe("nida")
    expect(searchSites("storage").map((site) => site.id)).toContain("terasandi")
    expect(searchSites("machine learning")[0].id).toBe("gambling-blocker")
    expect(searchSites("quran api")[0].id).toBe("quran-api")
    expect(searchSites("kyra").map((site) => site.id)).toContain("kyraos")
    expect(searchSites("desktop").map((site) => site.id)).toContain("nida")
    expect(searchSites("").map((site) => site.id)).toEqual(
      PROJECT_SITES.map((site) => site.id)
    )
    expect(searchSites("   ").map((site) => site.id)).toEqual(
      PROJECT_SITES.map((site) => site.id)
    )
    expect(searchSites("zzzznotaproject")).toEqual([])
  })

  it("requires every query term to match", () => {
    expect(searchSites("nida tauri")[0].id).toBe("nida")
    expect(searchSites("quran api")[0].id).toBe("quran-api")
    expect(searchSites("nida zzzz")).toEqual([])
    expect(searchSites("do a barrel roll")).toEqual([])
  })

  it("suggests a query for every project", () => {
    expect(SUGGESTED_QUERIES).toHaveLength(PROJECT_SITES.length)
    PROJECT_SITES.forEach((site, index) => {
      expect(
        searchSites(SUGGESTED_QUERIES[index]).map((item) => item.id)
      ).toContain(site.id)
    })
  })

  it("highlights query terms safely", () => {
    expect(highlightTerms("", "nida")).toEqual([{ text: "", match: false }])
    expect(highlightTerms("Nida app", "  ")).toEqual([
      { text: "Nida app", match: false },
    ])

    const segments = highlightTerms("Quran API and quran", "quran api")
    expect(segments.filter((segment) => segment.match)).toEqual([
      { text: "Quran", match: true },
      { text: "API", match: true },
      { text: "quran", match: true },
    ])
    expect(segments.map((segment) => segment.text).join("")).toBe(
      "Quran API and quran"
    )

    const literal = highlightTerms("c++ [x] (a) c++", "c++ [x] (a)")
    expect(
      literal.filter((segment) => segment.match).map((s) => s.text)
    ).toEqual(["c++", "[x]", "(a)", "c++"])
  })
})

describe("KSE filters", () => {
  it("lists unique theme and stack options", () => {
    const options = getFilterOptions(PROJECT_SITES)
    expect(options.themes).toContain("Islamic")
    expect(options.themes).toContain("Desktop")
    expect(new Set(options.themes).size).toBe(options.themes.length)
    expect(options.stacks).toContain("TypeScript")
    expect(new Set(options.stacks).size).toBe(options.stacks.length)
  })

  it("filters projects by theme and stack", () => {
    expect(
      filterSites(PROJECT_SITES, { themes: ["Islamic"], stacks: [] }).map(
        (site) => site.id
      )
    ).toEqual(["nida", "quran-api"])
    expect(
      filterSites(PROJECT_SITES, { themes: [], stacks: ["Docker"] }).map(
        (site) => site.id
      )
    ).toEqual(["terasandi", "simba", "quran-api"])
    expect(
      filterSites(PROJECT_SITES, {
        themes: ["Web"],
        stacks: ["Docker"],
      }).map((site) => site.id)
    ).toEqual(["terasandi", "simba"])
    expect(
      filterSites(PROJECT_SITES, {
        themes: ["Desktop", "Storage"],
        stacks: [],
      }).map((site) => site.id)
    ).toEqual(["nida", "terasandi", "kyraos"])
    expect(
      filterSites(PROJECT_SITES, { themes: ["Nonexistent"], stacks: [] })
    ).toEqual([])
  })
})
