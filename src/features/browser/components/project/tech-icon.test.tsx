// @vitest-environment jsdom
import { render } from "@testing-library/react"

import {
  GitHubIcon,
  TechIcon,
} from "@/features/browser/components/project/tech-icon"

describe("TechIcon", () => {
  it("renders brand icons for known stacks and a fallback for unknown names", () => {
    const names = [
      "Tauri 2",
      "React 19",
      "TypeScript",
      "Rust",
      "Tailwind CSS 4",
      "Next.js 16",
      "PostgreSQL",
      "Drizzle ORM",
      "MinIO / S3",
      "Redis",
      "Docker",
      "Python 3.13",
      "FastAPI",
      "TensorFlow",
      "scikit-learn",
      "Playwright",
      "WXT",
      "tRPC",
      "Prisma",
      "Better Auth",
      "NestJS",
      "Vite 8",
      "shadcn/ui",
      "Zustand",
      "Motion",
      "xterm.js",
      "Unknown Tech",
    ]

    for (const name of names) {
      const { container, unmount } = render(
        <TechIcon name={name} className="extra" />
      )
      expect(container.querySelectorAll("svg").length).toBeGreaterThan(0)
      unmount()
    }
  })

  it("renders light and dark GitHub marks", () => {
    const { container } = render(<GitHubIcon className="extra" />)
    expect(container.querySelectorAll("svg")).toHaveLength(2)
    expect(container.querySelector("svg.dark\\:hidden")).not.toBeNull()
  })
})
