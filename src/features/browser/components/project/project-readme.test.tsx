import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { ProjectReadme } from "@/features/browser/components/project/project-readme"
import {
  ProjectSiteDetails,
  ProjectSitePage,
} from "@/features/browser/components/pages/project-site-page"
import { PROJECT_SITES } from "@/lib/browser/projects"

const NIDA = PROJECT_SITES[0]
const TERASANDI = PROJECT_SITES[1]

function noop() {}

const README_SAMPLE = `# Nida

<img src="docs/screenshot.png" alt="Nida screenshot" width="720">

<p align="center">Centered raw HTML</p>

[Features](#features) · [Tauri](https://tauri.app) · [License](LICENSE) · [Bad](javascript:alert(1))

[![CI](https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml/badge.svg)](https://github.com/rizkyfauziilmi/nida/actions)

## Features

- [x] On-device prayer times
- [ ] Mobile app

| Col | Value |
| --- | --- |
| A | B |

> Offline first.

\`\`\`ts
const answer = 42
\`\`\`

<script>alert("xss")</script>
<iframe src="https://example.com/embed"></iframe>
<img src="data:image/svg+xml,evil">
`

describe("ProjectReadme", () => {
  it("renders sanitized GFM with rewritten local URLs and no anchors or iframes", () => {
    const html = renderToString(
      <ProjectReadme site={NIDA} markdown={README_SAMPLE} onNavigate={noop} />
    )

    expect(html).toContain('id="nida"')
    expect(html).toContain('id="features"')
    expect(html).toContain(
      'src="https://raw.githubusercontent.com/rizkyfauziilmi/nida/HEAD/docs/screenshot.png"'
    )
    expect(html).toContain('alt="Nida screenshot"')
    expect(html).toContain('width="720"')
    expect(html).toContain("Centered raw HTML")
    expect(html).toContain("text-center")
    expect(html).toContain("Tauri")
    expect(html).toContain(
      "https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml/badge.svg"
    )
    expect(html).toContain("On-device prayer times")
    expect(html).toContain('type="checkbox"')
    expect(html).toContain("<table")
    expect(html).toContain("Offline first.")
    expect(html).toContain("language-ts")
    expect(html).toContain('data-slot="button"')
    expect(html).not.toContain("<a ")
    expect(html).not.toContain("<iframe")
    expect(html).not.toContain("<script")
    expect(html).not.toContain("alert(")
    expect(html).not.toContain("javascript:")
    expect(html).not.toContain("data:image")
  })
})

describe("ProjectSiteDetails", () => {
  it("renders the custom fallback details", () => {
    const html = renderToString(
      <ProjectSiteDetails site={TERASANDI} onHome={noop} onNavigate={noop} />
    )

    expect(html).toContain("Terasandi")
    expect(html).toContain("Your files. Your control.")
    expect(html).toContain("What it does")
    expect(html).toContain("MinIO / S3")
    expect(html).toContain('aria-label="Filter by theme Self-hosted"')
    expect(html).toContain('aria-label="Filter by stack MinIO / S3"')
    expect(html).toContain("Theme")
    expect(html).toContain("Self-hosted")
    expect(html).toContain("Tech stack")
    expect(html).toContain("Back to KSE")
    expect(html).not.toContain("<a ")
    expect(html).not.toContain("<iframe")
  })
})

describe("ProjectSitePage", () => {
  it("shows the README loading state before the fetch resolves", () => {
    const html = renderToString(
      <ProjectSitePage site={TERASANDI} onHome={noop} onNavigate={noop} />
    )

    expect(html).toContain("Terasandi")
    expect(html).toContain("Loading Terasandi README")
    expect(html).toContain("Self-hosted")
    expect(html).toContain("MinIO / S3")
    expect(html).toContain('aria-label="Filter by theme Self-hosted"')
    expect(html).toContain('aria-label="Filter by stack MinIO / S3"')
    expect(html).toContain('data-slot="spinner"')
    expect(html).toContain("Open in GitHub")
    expect(html).toContain("Back to KSE")
    expect(html).not.toContain("What it does")
    expect(html).not.toContain("<a ")
    expect(html).not.toContain("<iframe")
  })
})
