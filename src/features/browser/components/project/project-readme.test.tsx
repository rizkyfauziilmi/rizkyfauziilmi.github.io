// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"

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
  it("renders markdown for a site without a repository", () => {
    const site = { ...NIDA, repo: undefined }
    render(
      <ProjectReadme
        site={site}
        markdown={"![Shot](docs/shot.png)\n\n[Home](https://example.com)"}
        onNavigate={noop}
      />
    )

    expect(screen.getByRole("img", { name: "Shot" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument()
  })

  it("renders sanitized GFM with rewritten local URLs and no anchors or iframes", () => {
    const { container } = render(
      <ProjectReadme site={NIDA} markdown={README_SAMPLE} onNavigate={noop} />
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Nida" })
    ).toHaveAttribute("id", "nida")
    expect(
      screen.getByRole("heading", { level: 2, name: "Features" })
    ).toHaveAttribute("id", "features")
    expect(
      screen.getByRole("img", { name: "Nida screenshot" })
    ).toHaveAttribute(
      "src",
      "https://raw.githubusercontent.com/rizkyfauziilmi/nida/HEAD/docs/screenshot.png"
    )
    expect(
      screen.getByRole("img", { name: "Nida screenshot" })
    ).toHaveAttribute("width", "720")
    expect(screen.getByText("Centered raw HTML")).toHaveClass("text-center")
    expect(screen.getByRole("button", { name: "Tauri" })).toBeInTheDocument()
    expect(screen.getByRole("img", { name: /CI/ })).toHaveAttribute(
      "src",
      "https://github.com/rizkyfauziilmi/nida/actions/workflows/ci.yml/badge.svg"
    )
    expect(screen.getByText("On-device prayer times")).toBeInTheDocument()
    expect(screen.getAllByRole("checkbox")).toHaveLength(2)
    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("Offline first.")).toBeInTheDocument()
    expect(container.querySelector("code.language-ts")).not.toBeNull()
    expect(screen.getByRole("button", { name: "Tauri" })).toHaveAttribute(
      "data-slot",
      "button"
    )
    expect(container.querySelector("a")).toBeNull()
    expect(container.querySelector("iframe")).toBeNull()
    expect(container.querySelector("script")).toBeNull()
    expect(container.innerHTML).not.toContain("alert(")
    expect(container.innerHTML).not.toContain("javascript:")
    expect(container.innerHTML).not.toContain("data:image")
  })
})

describe("ProjectSiteDetails", () => {
  it("renders the custom fallback details", () => {
    const { container } = render(
      <ProjectSiteDetails site={TERASANDI} onHome={noop} onNavigate={noop} />
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Terasandi" })
    ).toBeInTheDocument()
    expect(screen.getByText("Your files. Your control.")).toBeInTheDocument()
    expect(screen.getByText("What it does")).toBeInTheDocument()
    expect(screen.getByText("MinIO / S3")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Filter by theme Self-hosted" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Filter by stack MinIO / S3" })
    ).toBeInTheDocument()
    expect(screen.getByText("Theme")).toBeInTheDocument()
    expect(screen.getByText("Self-hosted")).toBeInTheDocument()
    expect(screen.getByText("Tech stack")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Back to KSE" })
    ).toBeInTheDocument()
    expect(container.querySelector("a")).toBeNull()
    expect(container.querySelector("iframe")).toBeNull()
  })
})

describe("ProjectSitePage", () => {
  it("shows the README loading state before the fetch resolves", () => {
    const { container } = render(
      <ProjectSitePage site={TERASANDI} onHome={noop} onNavigate={noop} />
    )

    expect(screen.getByText("Terasandi")).toBeInTheDocument()
    expect(screen.getByText(/Loading Terasandi README/)).toBeInTheDocument()
    expect(screen.getByText("Self-hosted")).toBeInTheDocument()
    expect(screen.getByText("MinIO / S3")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Filter by theme Self-hosted" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Filter by stack MinIO / S3" })
    ).toBeInTheDocument()
    expect(container.querySelector('[data-slot="spinner"]')).not.toBeNull()
    expect(
      screen.getByRole("button", { name: "Open in GitHub" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Back to KSE" })
    ).toBeInTheDocument()
    expect(screen.queryByText("What it does")).not.toBeInTheDocument()
    expect(container.querySelector("a")).toBeNull()
    expect(container.querySelector("iframe")).toBeNull()
  })
})
