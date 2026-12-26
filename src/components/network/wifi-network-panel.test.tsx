// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { WifiNetworkPanel } from "@/components/network/wifi-network-panel"
import { Collapsible } from "@/components/ui/collapsible"

function defaultConnect(_id: string, password?: string): Promise<boolean> {
  return Promise.resolve(password === undefined || password === "mercury")
}

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof WifiNetworkPanel>> = {}
) {
  const props: React.ComponentProps<typeof WifiNetworkPanel> = {
    wifi: true,
    wifiNetworkId: "kyranet",
    unlockedWifiIds: [],
    wifiAutoConnect: false,
    onConnectWifi: vi.fn(defaultConnect),
    onDisconnectWifi: vi.fn(),
    onWifiAutoConnectChange: vi.fn(),
    ...overrides,
  }
  return {
    props,
    ...render(
      <Collapsible open>
        <WifiNetworkPanel {...props} />
      </Collapsible>
    ),
  }
}

describe("WifiNetworkPanel", () => {
  it("shows connected, disconnected, and Wi-Fi-off summaries", () => {
    const { rerender, props } = renderPanel()
    const description = () =>
      document.querySelector('[data-slot="card-description"]')
    expect(description()).toHaveTextContent("Connected to KyraNet")
    const active = screen.getByLabelText("Connect to KyraNet")
    expect(active).toHaveAttribute("aria-pressed", "true")
    expect(active.querySelector(".lucide-check")).not.toBeNull()

    rerender(
      <Collapsible open>
        <WifiNetworkPanel {...props} wifiNetworkId={null} />
      </Collapsible>
    )
    expect(description()).toHaveTextContent("Not connected")

    rerender(
      <Collapsible open>
        <WifiNetworkPanel {...props} wifi={false} wifiNetworkId="kyranet" />
      </Collapsible>
    )
    expect(description()).toHaveTextContent("Wi-Fi is off")
  })

  it("connects open networks, disconnects the active one, and updates auto-connect", async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderPanel({
      wifi: false,
      wifiNetworkId: null,
    })

    await user.click(screen.getByLabelText("Connect to KyraNet"))
    expect(props.onConnectWifi).toHaveBeenCalledWith("kyranet")

    const autoConnect = screen.getByRole("switch", {
      name: "Auto-connect when Wi-Fi turns on",
    })
    await user.click(autoConnect)
    expect(vi.mocked(props.onWifiAutoConnectChange).mock.calls[0]?.[0]).toBe(
      true
    )

    rerender(
      <Collapsible open>
        <WifiNetworkPanel {...props} wifi wifiNetworkId="kyranet" />
      </Collapsible>
    )
    await user.click(screen.getByLabelText("Connect to KyraNet"))
    expect(props.onDisconnectWifi).toHaveBeenCalledTimes(1)
    expect(props.onConnectWifi).toHaveBeenCalledTimes(1)
  })

  it("opens and closes locked network challenges", async () => {
    const user = userEvent.setup()
    renderPanel()
    const quiz = screen.getByLabelText("Connect to QuizMaster_Guest")

    expect(quiz).toHaveAttribute("aria-expanded", "false")
    expect(quiz.querySelector(".lucide-lock")).not.toBeNull()

    await user.click(quiz)

    expect(quiz).toHaveAttribute("aria-expanded", "true")
    expect(
      screen.getByText("Which planet is closest to the Sun?")
    ).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Password")).toHaveAttribute(
      "aria-label",
      "Password for QuizMaster_Guest"
    )

    await user.click(screen.getByText("QuizMaster_Guest"))
    expect(screen.queryByPlaceholderText("Password")).not.toBeInTheDocument()
  })

  it("delegates password validation, clears the error on edit, and connects on success", async () => {
    const user = userEvent.setup()
    const { props } = renderPanel()
    await user.click(screen.getByLabelText("Connect to QuizMaster_Guest"))
    const input = screen.getByLabelText("Password for QuizMaster_Guest")
    const connect = screen.getByRole("button", { name: "Connect" })

    expect(connect).toBeDisabled()

    await user.type(input, "wrong")
    expect(connect).toBeEnabled()
    await user.click(connect)

    expect(await screen.findByText("Wrong password")).toBeInTheDocument()
    expect(props.onConnectWifi).toHaveBeenCalledWith("quiz-master", "wrong")

    await user.type(input, "!")
    expect(screen.queryByText("Wrong password")).not.toBeInTheDocument()

    await user.clear(input)
    await user.type(input, "mercury")
    await user.click(connect)

    await waitFor(() => {
      expect(props.onConnectWifi).toHaveBeenLastCalledWith(
        "quiz-master",
        "mercury"
      )
    })
    await waitFor(() => {
      expect(
        screen.queryByLabelText("Password for QuizMaster_Guest")
      ).not.toBeInTheDocument()
    })
  })

  it("shows Wrong password when the connection handler throws", async () => {
    const user = userEvent.setup()
    renderPanel({
      onConnectWifi: vi.fn(() => Promise.reject(new Error("boom"))),
    })
    await user.click(screen.getByLabelText("Connect to QuizMaster_Guest"))
    await user.type(
      screen.getByLabelText("Password for QuizMaster_Guest"),
      "mercury"
    )
    await user.click(screen.getByRole("button", { name: "Connect" }))

    expect(await screen.findByText("Wrong password")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Connect" })).toBeEnabled()
  })

  it("skips the challenge for previously unlocked networks", async () => {
    const user = userEvent.setup()
    renderPanel({ unlockedWifiIds: ["math-lab-5g"] })
    const unlocked = screen.getByLabelText("Connect to MathLab_5G")

    expect(unlocked.querySelector(".lucide-lock")).toBeNull()
    await user.click(unlocked)

    expect(screen.queryByPlaceholderText("Password")).not.toBeInTheDocument()
  })

  it("shows pending state and ignores duplicate submits while checking", async () => {
    let resolvePassword!: (valid: boolean) => void
    const pending = new Promise<boolean>((resolve) => {
      resolvePassword = resolve
    })
    const user = userEvent.setup()
    const { props } = renderPanel({
      wifiNetworkId: null,
      onConnectWifi: vi.fn(() => pending),
    })
    await user.click(screen.getByLabelText("Connect to QuizMaster_Guest"))
    const input = screen.getByLabelText("Password for QuizMaster_Guest")
    await user.type(input, "mercury")
    await user.click(screen.getByRole("button", { name: "Connect" }))

    expect(screen.getByRole("button", { name: "Checking…" })).toBeDisabled()
    fireEvent.submit(input.closest("form")!)
    expect(props.onConnectWifi).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolvePassword(true)
      await pending
    })

    expect(props.onConnectWifi).toHaveBeenCalledWith("quiz-master", "mercury")
    expect(screen.queryByPlaceholderText("Password")).not.toBeInTheDocument()
  })

  it("ignores pending challenge results after unmount", async () => {
    let resolvePassword!: (valid: boolean) => void
    const pending = new Promise<boolean>((resolve) => {
      resolvePassword = resolve
    })
    const user = userEvent.setup()
    const { unmount } = renderPanel({
      onConnectWifi: vi.fn(() => pending),
    })
    await user.click(screen.getByLabelText("Connect to QuizMaster_Guest"))
    await user.type(
      screen.getByLabelText("Password for QuizMaster_Guest"),
      "mercury"
    )
    await user.click(screen.getByRole("button", { name: "Connect" }))
    unmount()

    await act(async () => {
      resolvePassword(true)
      await pending
    })
  })
})
