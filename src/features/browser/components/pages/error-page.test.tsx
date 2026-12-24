// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ErrorPage } from "@/features/browser/components/pages/error-page"

describe("ErrorPage", () => {
  it("renders the not-found page with suggestions, search, and home actions", async () => {
    const user = userEvent.setup()
    const onHome = vi.fn()
    const onSearch = vi.fn()
    render(
      <ErrorPage
        kind="not-found"
        attemptedUrl="https://www.kse.com/missing"
        onHome={onHome}
        onSearch={onSearch}
      />
    )

    expect(screen.getByText("KSE error 404")).toBeInTheDocument()
    expect(screen.getByText("Page not found.")).toBeInTheDocument()
    expect(screen.getByText("Requested address")).toBeInTheDocument()
    expect(screen.getByText("https://www.kse.com/missing")).toBeInTheDocument()
    expect(screen.queryByText("Feeling bored?")).not.toBeInTheDocument()
    expect(screen.queryByText("KSE Snake")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "nida" }))
    expect(onSearch).toHaveBeenCalledWith("nida")

    const input = screen.getByLabelText("Search KSE")
    await user.type(input, "  quran   api  ")
    fireEvent.submit(input.closest("form")!)
    expect(onSearch).toHaveBeenLastCalledWith("quran api")

    await user.click(screen.getByRole("button", { name: "Back to KSE" }))
    expect(onHome).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Go to KSE home" }))
    expect(onHome).toHaveBeenCalledTimes(2)
  })

  it("renders the blocked page and handles an empty attempted address", async () => {
    const user = userEvent.setup()
    const onHome = vi.fn()
    const onSearch = vi.fn()
    const { rerender } = render(
      <ErrorPage
        kind="blocked"
        attemptedUrl="https://example.com"
        onHome={onHome}
        onSearch={onSearch}
      />
    )

    expect(screen.getByText("KSE network boundary")).toBeInTheDocument()
    expect(screen.getByText("This address isn't on KSE.")).toBeInTheDocument()
    expect(screen.getByText("https://example.com")).toBeInTheDocument()
    expect(screen.queryByText("ERR_INTERNET_DISCONNECTED")).toBeNull()

    rerender(
      <ErrorPage
        kind="blocked"
        attemptedUrl=""
        onHome={onHome}
        onSearch={onSearch}
      />
    )
    expect(screen.getByText("No address was provided.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Back to KSE" }))
    expect(onHome).toHaveBeenCalledTimes(1)
  })

  it("renders the offline page and toggles the Snake game", async () => {
    const user = userEvent.setup()
    const { container } = render(<ErrorPage kind="offline" />)

    expect(screen.getByText("KSE network offline")).toBeInTheDocument()
    expect(screen.getByText("No internet connection.")).toBeInTheDocument()
    expect(screen.getByText("No network connected")).toBeInTheDocument()
    expect(screen.getByText("ERR_INTERNET_DISCONNECTED")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Go to KSE home" })
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Feeling bored?" }))
    expect(screen.getByRole("button", { name: "Hide Snake" })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
    expect(screen.getByText("KSE Snake")).toBeInTheDocument()
    expect(container.querySelector("#offline-snake-game")).not.toBeNull()

    await user.click(screen.getByRole("button", { name: "Hide Snake" }))
    expect(
      screen.getByRole("button", { name: "Feeling bored?" })
    ).toHaveAttribute("aria-expanded", "false")
    await waitFor(() => {
      expect(screen.queryByText("KSE Snake")).not.toBeInTheDocument()
    })
  })
})
