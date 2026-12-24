// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"

import App from "@/App"
import { ThemeProvider } from "@/components/theme-provider"
import { useSessionStore } from "@/store/session"

function renderApp() {
  return render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  )
}

describe("App", () => {
  beforeEach(() => {
    useSessionStore.setState({ screen: "desktop" })
  })

  it("renders the top bar and dock by default", () => {
    const { container } = renderApp()

    expect(screen.getByLabelText("Open calendar")).toBeInTheDocument()
    expect(screen.getByLabelText("Workspace 1")).toBeInTheDocument()
    expect(screen.getByLabelText("Dock")).toBeInTheDocument()
    expect(screen.getByLabelText("Finder")).toBeInTheDocument()
    expect(screen.getByLabelText("Browser")).toBeInTheDocument()
    expect(screen.getByLabelText("Code")).toBeInTheDocument()
    expect(screen.getByLabelText("Terminal")).toBeInTheDocument()
    expect(screen.getByLabelText("Trash")).toBeInTheDocument()
    expect(container.querySelector(".lucide-zap")).toBeNull()
    expect(screen.queryByText(/August 2022/)).not.toBeInTheDocument()
    expect(screen.queryByText(/5\.18\.14/)).not.toBeInTheDocument()
    expect(screen.queryByText("Knee Socks")).not.toBeInTheDocument()
    expect(screen.queryByText("Screenshot Tool")).not.toBeInTheDocument()
  })

  it("shows slashed icons for off wifi and bluetooth, and hides inactive extras", () => {
    const { container } = renderApp()

    expect(container.querySelector(".lucide-wifi.size-3\\.5")).not.toBeNull()
    expect(
      container.querySelector(".lucide-bluetooth-off.size-3\\.5")
    ).not.toBeNull()
    expect(
      container.querySelector(".lucide-volume-2.size-3\\.5")
    ).not.toBeNull()
    expect(container.querySelector(".lucide-plane")).toBeNull()
    expect(container.querySelector(".lucide-moon-star")).toBeNull()
    expect(container.querySelector(".lucide-coffee")).toBeNull()
    expect(container.querySelector(".lucide-battery")).toBeNull()
  })
})
