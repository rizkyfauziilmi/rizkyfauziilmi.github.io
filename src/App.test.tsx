// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"

import App from "@/App"
import { ThemeProvider } from "@/components/theme-provider"
import { useAuthStore } from "@/store/auth"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

function renderApp() {
  return render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  )
}

describe("App", () => {
  beforeEach(() => {
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
    useSessionStore.setState({ screen: "desktop" })
    useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
  })

  it("renders the top bar and dock by default", () => {
    const { container } = renderApp()

    expect(screen.getByLabelText("Open calendar")).toBeInTheDocument()
    expect(screen.queryByLabelText("Workspace 1")).not.toBeInTheDocument()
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
