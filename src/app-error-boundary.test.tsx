// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

const desktopMock = vi.hoisted(() => ({ shouldThrow: false }))

vi.mock("@/layouts/desktop-layout", () => ({
  DesktopLayout: () => {
    if (desktopMock.shouldThrow) throw new Error("shell exploded")
    return <p>desktop-shell</p>
  },
}))

import App from "@/App"

describe("App desktop error boundary", () => {
  afterEach(() => {
    desktopMock.shouldThrow = false
  })

  it("isolates a desktop crash and recovers on retry", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    desktopMock.shouldThrow = true

    render(<App />)

    expect(screen.getByText("Desktop crashed")).toBeInTheDocument()
    expect(screen.getByText("shell exploded")).toBeInTheDocument()

    desktopMock.shouldThrow = false
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(screen.getByText("desktop-shell")).toBeInTheDocument()

    consoleError.mockRestore()
  })

  it("offers a reload link from the fallback", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    desktopMock.shouldThrow = true

    render(<App />)

    expect(screen.getByRole("button", { name: "Reload page" })).toHaveAttribute(
      "href",
      "/"
    )

    consoleError.mockRestore()
  })
})
