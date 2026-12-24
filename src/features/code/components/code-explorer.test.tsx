// @vitest-environment jsdom
import type { ComponentProps } from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"

import { CodeExplorer } from "@/features/code/components/code-explorer"

function renderExplorer(
  overrides: Partial<ComponentProps<typeof CodeExplorer>> = {}
) {
  const props = {
    activeFileId: "README.md",
    expandedFolders: ["skills"],
    openFiles: ["README.md", "profile.ts"],
    onOpenFile: vi.fn(),
    onToggleFolder: vi.fn(),
    ...overrides,
  }
  const result = render(<CodeExplorer {...props} />)
  return { ...result, props }
}

describe("CodeExplorer", () => {
  it("renders folders and files, opens files, and marks active and open rows", () => {
    const { props } = renderExplorer()
    const explorer = screen.getByLabelText("Explorer")

    expect(within(explorer).getByText("portfolio-skills")).toBeInTheDocument()
    expect(within(explorer).getByText("Read-only")).toBeInTheDocument()
    expect(within(explorer).getByText("skills")).toBeInTheDocument()
    expect(within(explorer).getByText("frontend.json")).toBeInTheDocument()
    expect(within(explorer).getByText("README.md")).toBeInTheDocument()
    expect(within(explorer).getByText("profile.ts")).toBeInTheDocument()

    const active = within(explorer).getByTitle("README.md")
    expect(active).toHaveAttribute("aria-current", "page")

    const openInactive = within(explorer).getByTitle("profile.ts")
    expect(openInactive.querySelector(".bg-primary\\/60")).not.toBeNull()

    fireEvent.click(within(explorer).getByTitle("skills/backend.yaml"))
    expect(props.onOpenFile).toHaveBeenCalledWith("skills/backend.yaml")

    fireEvent.click(openInactive)
    expect(props.onOpenFile).toHaveBeenLastCalledWith("profile.ts")

    fireEvent.click(within(explorer).getByText("skills"))
    expect(props.onToggleFolder).toHaveBeenCalledWith("skills")
  })

  it("hides files in collapsed folders and toggles them open", () => {
    const { props } = renderExplorer({
      expandedFolders: [],
      activeFileId: null,
      openFiles: [],
    })
    const explorer = screen.getByLabelText("Explorer")

    expect(
      within(explorer).queryByTitle("skills/frontend.json")
    ).not.toBeInTheDocument()
    expect(within(explorer).getByTitle("README.md")).not.toHaveAttribute(
      "aria-current"
    )

    fireEvent.click(within(explorer).getByText("skills"))
    expect(props.onToggleFolder).toHaveBeenCalledWith("skills")
  })
})
