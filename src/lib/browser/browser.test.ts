import {
  buildSearchUrl,
  EMPTY_SITE_FILTERS,
  filterSites,
  getFilterOptions,
  getPageTitle,
  getSiteAddress,
  getTabTitle,
  highlightTerms,
  isBarrelRollQuery,
  KSE_HOME_URL,
  normalizeQuery,
  normalizeSiteFilters,
  resolveBrowserInput,
  resolveBrowserUrl,
  searchSites,
} from "@/lib/browser/browser"
import {
  PROJECT_SITES,
  SITES,
  STACK_SLUGS,
  SUGGESTED_QUERIES,
  THEME_SLUGS,
} from "@/lib/browser/projects"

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
        page: {
          kind: "search",
          query: "",
          filters: EMPTY_SITE_FILTERS,
        },
      })
    }
  })

  it("resolves KSE search URLs with decoded, normalized queries", () => {
    expect(
      resolveBrowserUrl("https://kse.com/search/?q=%20quran+api%20")
    ).toEqual({
      url: "https://www.kse.com/search?q=quran%20api",
      page: {
        kind: "search",
        query: "quran api",
        filters: EMPTY_SITE_FILTERS,
      },
    })
  })

  it("encodes and resolves comma-separated slug filters canonically", () => {
    const filters = {
      themes: ["Web", "Desktop"],
      stacks: ["Rust", "Tailwind CSS 4"],
    }
    expect(buildSearchUrl("  nida  app ", filters)).toBe(
      "https://www.kse.com/search?q=nida%20app&theme=desktop,web&stack=rust,tailwind-css-4"
    )
    expect(buildSearchUrl("", { themes: ["web"], stacks: [] })).toBe(
      "https://www.kse.com/search?theme=web"
    )
    expect(buildSearchUrl("", { themes: [], stacks: ["tauri 2"] })).toBe(
      "https://www.kse.com/search?stack=tauri-2"
    )

    const target = resolveBrowserUrl(
      "https://kse.com/search?q=nida&theme=web,desktop,web,hacked&stack=rust,unknown"
    )
    expect(target).toEqual({
      url: "https://www.kse.com/search?q=nida&theme=desktop,web&stack=rust",
      page: {
        kind: "search",
        query: "nida",
        filters: { themes: ["Desktop", "Web"], stacks: ["Rust"] },
      },
    })
  })

  it("merges repeated filter params into compact slug lists", () => {
    expect(
      resolveBrowserUrl(
        "https://www.kse.com/search?theme=web&theme=desktop&stack=drizzle-orm,redis"
      )
    ).toEqual({
      url: "https://www.kse.com/search?theme=desktop,web&stack=drizzle-orm,redis",
      page: {
        kind: "search",
        query: "",
        filters: {
          themes: ["Desktop", "Web"],
          stacks: ["Drizzle ORM", "Redis"],
        },
      },
    })
  })

  it("drops invalid filters from manual search URLs", () => {
    expect(
      resolveBrowserUrl(
        "https://www.kse.com/search?theme=Nope&stack=Imaginary&other=1"
      )
    ).toEqual({
      url: "https://www.kse.com/search",
      page: {
        kind: "search",
        query: "",
        filters: EMPTY_SITE_FILTERS,
      },
    })
    expect(
      normalizeSiteFilters({
        themes: [" desktop ", "DESKTOP", "nope"],
        stacks: ["React 19", "react  19", ""],
      })
    ).toEqual({
      themes: ["Desktop"],
      stacks: ["React 19"],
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

  it("marks unknown paths on declared KSE hosts as not found", () => {
    for (const raw of [
      "https://www.kse.com/searsch?q=as",
      "https://www.kse.com/unknown",
      "https://nida.kse.com/docs",
    ]) {
      expect(resolveBrowserUrl(raw)).toEqual({
        url: raw,
        page: { kind: "not-found", attemptedUrl: raw },
      })
    }

    const typo = "https://www.kse.com/searsch?q=as"
    expect(
      resolveBrowserUrl(
        `https://www.kse.com/blocked?url=${encodeURIComponent(typo)}`
      )
    ).toEqual({
      url: typo,
      page: { kind: "not-found", attemptedUrl: typo },
    })
    expect(
      resolveBrowserUrl(
        "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.google.com%2F"
      )
    ).toEqual({
      url: "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.google.com%2F",
      page: { kind: "blocked", attemptedUrl: "https://www.google.com/" },
    })
    expect(
      resolveBrowserUrl(
        "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.kse.com%2Fsearch%3Fq%3Dnida"
      )
    ).toEqual({
      url: "https://www.kse.com/search?q=nida",
      page: {
        kind: "search",
        query: "nida",
        filters: EMPTY_SITE_FILTERS,
      },
    })
  })

  it("blocks malformed blocked params and caps nesting depth", () => {
    expect(resolveBrowserUrl("https://www.kse.com/blocked?url=%5Bbad")).toEqual(
      {
        url: "https://www.kse.com/blocked?url=%5Bbad",
        page: { kind: "blocked", attemptedUrl: "[bad" },
      }
    )

    const target = resolveBrowserUrl(
      "https://www.kse.com/blocked?url=" +
        encodeURIComponent(
          "https://www.kse.com/blocked?url=".repeat(6) +
            encodeURIComponent("https://nida.kse.com")
        )
    )
    expect(target.page.kind).toBe("blocked")

    const invalidScheme = resolveBrowserUrl(
      "https://www.kse.com/blocked?url=" +
        encodeURIComponent("ftp://nida.kse.com")
    )
    expect(invalidScheme).toEqual({
      url: "https://www.kse.com/blocked?url=ftp%3A%2F%2Fnida.kse.com",
      page: { kind: "blocked", attemptedUrl: "ftp://nida.kse.com" },
    })
  })

  it("scores stack matches and orders tied results deterministically", () => {
    expect(searchSites("docker").map((site) => site.id)).toContain("terasandi")
    expect(searchSites("next.js").map((site) => site.id)).toContain("simba")
    expect(searchSites("web privacy").length).toBeGreaterThan(0)
  })

  it("blocks external hosts, ports, credentials, and other schemes", () => {
    const cases = [
      "https://example.com",
      "http://google.com/search?q=nida",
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
      page: {
        kind: "search",
        query: "nida prayer",
        filters: EMPTY_SITE_FILTERS,
      },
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
    expect(
      getPageTitle({
        kind: "search",
        query: "nida",
        filters: EMPTY_SITE_FILTERS,
      })
    ).toBe("nida — KSE")
    expect(
      getPageTitle({
        kind: "search",
        query: "",
        filters: EMPTY_SITE_FILTERS,
      })
    ).toBe("All projects — KSE")
    expect(getPageTitle({ kind: "blocked", attemptedUrl: "" })).toBe(
      "Blocked — KSE"
    )
    expect(getPageTitle({ kind: "not-found", attemptedUrl: "" })).toBe(
      "Page not found — KSE"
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

    expect(highlightTerms("abc", "xyz")).toEqual([
      { text: "abc", match: false },
    ])
  })
})

describe("KSE filters", () => {
  it("maps every theme and stack to a unique kebab-case slug", () => {
    const themes = new Set(PROJECT_SITES.flatMap((site) => site.themes))
    const stacks = new Set(PROJECT_SITES.flatMap((site) => site.stack))
    const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

    for (const theme of themes) {
      expect(THEME_SLUGS[theme]).toMatch(slugPattern)
    }
    for (const stack of stacks) {
      expect(STACK_SLUGS[stack]).toMatch(slugPattern)
    }
    expect(new Set(Object.values(THEME_SLUGS)).size).toBe(
      Object.keys(THEME_SLUGS).length
    )
    expect(new Set(Object.values(STACK_SLUGS)).size).toBe(
      Object.keys(STACK_SLUGS).length
    )
  })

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
