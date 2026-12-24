// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => true,
}))

import App from "@/App"

describe("App on small viewports", () => {
  it("shows the mobile-unavailable notice instead of the desktop shell", () => {
    render(<App />)

    expect(
      screen.getByText("Mobile view is not available yet")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Please open this page on a desktop device.")
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("Dock")).not.toBeInTheDocument()
  })
})
