// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ContactForm } from "@/features/mail/components/contact-form"
import { CONTACT_EMAIL } from "@/features/mail/lib/contact"
import { useSettingsStore } from "@/store/settings"

describe("ContactForm", () => {
  it("validates required fields and email format", async () => {
    const user = userEvent.setup()
    render(<ContactForm />)

    await user.click(screen.getByRole("button", { name: "Send message" }))

    expect(
      await screen.findByText("Please enter your name.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Please enter your email address.")
    ).toBeInTheDocument()
    expect(screen.getByText("Please add a subject.")).toBeInTheDocument()
    expect(screen.getByText("Please write a message.")).toBeInTheDocument()

    await user.type(screen.getByLabelText("Email"), "not-an-email")
    await user.click(screen.getByRole("button", { name: "Send message" }))
    expect(
      await screen.findByText("Please enter a valid email address.")
    ).toBeInTheDocument()
  })

  it("opens a prefilled mailto draft and resets after editing", async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: { ...window.location, assign },
    })
    render(<ContactForm />)

    await user.type(screen.getByLabelText("Name"), "Rizky")
    await user.type(screen.getByLabelText("Email"), "rizky@example.com")
    await user.type(screen.getByLabelText("Subject"), "Hello")
    await user.type(screen.getByLabelText("Message"), "Nice site")
    await user.click(screen.getByRole("button", { name: "Send message" }))

    expect(
      await screen.findByText(
        "Opening your email app with the message prefilled..."
      )
    ).toBeInTheDocument()
    expect(assign).toHaveBeenCalledTimes(1)
    const url = String(assign.mock.calls[0]?.[0])
    expect(url).toContain(`mailto:${CONTACT_EMAIL}`)
    expect(url).toContain("subject=Hello")
    expect(url).toContain(encodeURIComponent("Nice site"))
    expect(url).toContain(encodeURIComponent("Rizky (rizky@example.com)"))

    await user.type(screen.getByLabelText("Name"), "!")
    expect(
      screen.getByText(
        "Opens your default email app with the message prefilled."
      )
    ).toBeInTheDocument()
  })

  it("disables sending while offline and restores after reconnect", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    render(<ContactForm />)

    const send = screen.getByRole("button", { name: "Send message" })
    expect(send).toBeDisabled()
    expect(send).toHaveAttribute("title", "Connect to Wi-Fi to send a message")
    expect(screen.getByText("Offline mode")).toBeInTheDocument()
    expect(
      screen.getByText("Connect to Wi-Fi to send a message.")
    ).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.queryByText("Offline mode")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled()
  })
})
