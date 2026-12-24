// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ProjectFilters } from "@/features/browser/components/search/project-filters"
import { SiteResults } from "@/features/browser/components/search/site-results"
import { TrySuggestions } from "@/features/browser/components/search/try-suggestions"
import { PROJECT_SITES } from "@/lib/browser/projects"

describe("TrySuggestions", () => {
  it("reports the clicked suggestion", async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<TrySuggestions onSearch={onSearch} className="extra" />)

    await user.click(screen.getByRole("button", { name: "kyraos" }))
    expect(onSearch).toHaveBeenCalledWith("kyraos")
  })
})

describe("SiteResults", () => {
  it("highlights matching terms and opens a site", async () => {
    const user = userEvent.setup()
    const onOpenSite = vi.fn()
    const { container } = render(
      <SiteResults
        sites={[PROJECT_SITES[0]]}
        query="nida"
        onOpenSite={onOpenSite}
      />
    )

    expect(container.querySelector("mark")).not.toBeNull()
    expect(screen.getByText("nida.kse.com")).toBeInTheDocument()
    expect(screen.getByText("Tauri 2")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Nida/ }))
    expect(onOpenSite).toHaveBeenCalledWith("https://nida.kse.com")
  })
})

describe("ProjectFilters", () => {
  it("renders active filters and clears them", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ProjectFilters
        options={{ themes: ["Desktop", "Web"], stacks: ["Docker", "React 19"] }}
        filters={{ themes: ["Desktop"], stacks: ["Docker"] }}
        onChange={onChange}
      />
    )

    expect(screen.getByText("Desktop")).toBeInTheDocument()
    expect(screen.getByText("Docker")).toBeInTheDocument()
    expect(screen.getByLabelText("Filter by theme")).toBeInTheDocument()
    expect(screen.getByLabelText("Filter by stack")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(onChange).toHaveBeenCalledWith({ themes: [], stacks: [] })
  })

  it("updates theme and stack selections from the comboboxes", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <ProjectFilters
        options={{ themes: ["Desktop", "Web"], stacks: ["Docker"] }}
        filters={{ themes: [], stacks: [] }}
        onChange={onChange}
      />
    )

    await user.click(screen.getByLabelText("Filter by theme"))
    await user.click(await screen.findByRole("option", { name: "Web" }))
    expect(onChange).toHaveBeenLastCalledWith({
      themes: ["Web"],
      stacks: [],
    })

    await user.click(screen.getByLabelText("Filter by stack"))
    await user.click(await screen.findByRole("option", { name: "Docker" }))
    expect(onChange).toHaveBeenLastCalledWith({
      themes: [],
      stacks: ["Docker"],
    })
  })
})
