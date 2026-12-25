// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import { ErrorFallback } from "@/components/error-fallback"

describe("ErrorFallback", () => {
  it("shows the title, message, retry, and optional action", () => {
    const onRetry = vi.fn()
    const onClose = vi.fn()
    render(
      <ErrorFallback
        title="Mail crashed"
        error={new Error("boom")}
        onRetry={onRetry}
        action={{ label: "Close window", onClick: onClose }}
      />
    )

    expect(screen.getByRole("alert")).toBeInTheDocument()
    expect(screen.getByText("Mail crashed")).toBeInTheDocument()
    expect(screen.getByText("boom")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole("button", { name: "Close window" }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("renders a link action and omits the secondary action by default", () => {
    const { rerender } = render(
      <ErrorFallback
        title="Desktop crashed"
        error="offline"
        onRetry={vi.fn()}
        action={{ label: "Reload page", href: "/" }}
      />
    )

    expect(screen.getByRole("button", { name: "Reload page" })).toHaveAttribute(
      "href",
      "/"
    )

    rerender(
      <ErrorFallback
        title="Desktop crashed"
        error="offline"
        onRetry={vi.fn()}
      />
    )
    expect(
      screen.queryByRole("button", { name: "Reload page" })
    ).not.toBeInTheDocument()
  })

  it("falls back to a generic message without a secondary action", () => {
    render(
      <ErrorFallback title="Terminal crashed" error="" onRetry={vi.fn()} />
    )

    expect(
      screen.getByText("An unexpected error occurred.")
    ).toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(1)
  })
})
