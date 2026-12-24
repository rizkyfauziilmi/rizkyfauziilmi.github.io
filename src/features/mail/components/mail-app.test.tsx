// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { SidebarProvider } from "@/components/ui/sidebar"
import { MailApp } from "@/features/mail/components/mail-app"
import { MailContact } from "@/features/mail/components/mail-contact"
import { MailList } from "@/features/mail/components/mail-list"
import { MailRail } from "@/features/mail/components/mail-rail"
import { MailReader } from "@/features/mail/components/mail-reader"
import { createInitialMailState } from "@/lib/mail/mail"
import { getMailMessage, MAIL_MESSAGES } from "@/lib/mail/mail-data"

const noop = () => {}

function renderReader(
  message: ReturnType<typeof getMailMessage>,
  flags: Partial<{
    read: boolean
    starred: boolean
    trashed: boolean
  }> = {}
) {
  return render(
    <MailReader
      message={message}
      read={flags.read ?? false}
      starred={flags.starred ?? false}
      trashed={flags.trashed ?? false}
      onToggleRead={noop}
      onToggleStar={noop}
      onTrash={noop}
      onRestore={noop}
      onBack={noop}
    />
  )
}

describe("MailApp", () => {
  it("renders folders, search, the seeded inbox, and the selected email", () => {
    const { container } = render(<MailApp />)

    expect(screen.getByLabelText("Mail folders")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Inbox, 3 unread" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Unread" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Starred" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Trash" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Contact" })).toBeInTheDocument()
    expect(
      screen.getByRole("searchbox", { name: "Search mail" })
    ).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Search mail")).toBeInTheDocument()

    const list = screen.getByRole("list", { name: "Inbox message list" })
    expect(
      within(list).getByText("Welcome to GitHub, rizkyfauziilmi")
    ).toBeInTheDocument()
    expect(
      within(list).getByText("Keep your GitHub account secure")
    ).toBeInTheDocument()
    expect(
      within(list).getByText("Welcome to LinkedIn, Rizky")
    ).toBeInTheDocument()
    expect(
      within(list).getByText("Welcome to Instagram, rizkyfauziilmi")
    ).toBeInTheDocument()
    expect(screen.queryByText("foldedll")).not.toBeInTheDocument()
    expect(within(list).getAllByText(/Unread:/).length).toBeGreaterThan(0)
    expect(within(list).getAllByText(/Read:/).length).toBeGreaterThan(0)

    expect(
      screen.getByRole("region", { name: "Account details" })
    ).toBeInTheDocument()
    expect(screen.getByText("Simulated sender")).toBeInTheDocument()
    expect(screen.getByText(/No real message was sent\./)).toBeInTheDocument()
    const accountLink = screen.getByRole("button", {
      name: "Open GitHub account (opens in a new tab)",
    })
    expect(accountLink).toHaveAttribute(
      "href",
      "https://github.com/rizkyfauziilmi"
    )
    expect(accountLink).toHaveAttribute("target", "_blank")
    expect(
      screen.getByRole("button", { name: "Mark as read" })
    ).toBeInTheDocument()
    expect(container.querySelector("iframe")).toBeNull()
  })
})

describe("MailRail", () => {
  it("shows notification badges for unread and trashed counts", () => {
    render(
      <SidebarProvider>
        <MailRail
          folder="inbox"
          unreadCount={1}
          trashedCount={2}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    expect(
      screen.getByRole("button", { name: "Inbox, 1 unread" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Trash, 2 items" })
    ).toBeInTheDocument()
  })

  it("uses a singular label for one trashed message", () => {
    render(
      <SidebarProvider>
        <MailRail
          folder="trash"
          unreadCount={0}
          trashedCount={1}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    expect(
      screen.getByRole("button", { name: "Trash, 1 item" })
    ).toBeInTheDocument()
  })
})

describe("MailReader", () => {
  it("renders real account links and read/star action states", () => {
    renderReader(getMailMessage("github-security"), {
      read: true,
      starred: true,
      trashed: true,
    })

    expect(
      screen.getByText("Keep your GitHub account secure")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Unstar message" })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: "Mark as unread" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Restore message" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Move to trash" })
    ).not.toBeInTheDocument()

    const accountLink = screen.getByRole("button", {
      name: "Open GitHub account (opens in a new tab)",
    })
    expect(accountLink).toHaveAttribute(
      "href",
      "https://github.com/rizkyfauziilmi"
    )
    expect(screen.getByText("Open Account")).toBeInTheDocument()
  })

  it("renders a real account link for every remaining sender", () => {
    renderReader(getMailMessage("instagram-welcome"))

    expect(
      screen.getByText("Welcome to Instagram, rizkyfauziilmi")
    ).toBeInTheDocument()
    expect(screen.queryByText("Placeholder")).not.toBeInTheDocument()
    expect(screen.queryByText("Coming soon")).not.toBeInTheDocument()

    const accountLink = screen.getByRole("button", {
      name: "Open Instagram account (opens in a new tab)",
    })
    expect(accountLink).toHaveAttribute(
      "href",
      "https://www.instagram.com/rizkyfauziilmi"
    )
    expect(screen.getByText("Open Account")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Mark as read" })
    ).toBeInTheDocument()
  })

  it("renders an empty prompt when no message is selected", () => {
    renderReader(null)

    expect(screen.getByText("Select a message")).toBeInTheDocument()
    expect(
      screen.getByText("Choose an email from the list to read it here.")
    ).toBeInTheDocument()
  })
})

describe("MailList", () => {
  it("renders an empty search state with a clear action", () => {
    render(
      <MailList
        folder="unread"
        query="zzz"
        messages={[]}
        selectedId={null}
        mailState={createInitialMailState()}
        onQueryChange={noop}
        onSelect={noop}
      />
    )

    expect(
      screen.getByRole("list", { name: "Unread message list" })
    ).toBeInTheDocument()
    expect(screen.getByText("No messages")).toBeInTheDocument()
    expect(
      screen.getByText("Try a different search term or clear the search.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Clear search" })
    ).toBeInTheDocument()
  })

  it("marks the selected row and unread rows", () => {
    render(
      <MailList
        folder="inbox"
        query=""
        messages={[MAIL_MESSAGES[0], MAIL_MESSAGES[3]]}
        selectedId="github-welcome"
        mailState={createInitialMailState()}
        onQueryChange={noop}
        onSelect={noop}
      />
    )

    const list = screen.getByRole("list", { name: "Inbox message list" })
    expect(
      within(list).getByText("Welcome to GitHub, rizkyfauziilmi")
    ).toBeInTheDocument()
    expect(
      within(list).getByText("Keep your GitHub account secure")
    ).toBeInTheDocument()
    expect(within(list).getAllByText(/Unread:/).length).toBeGreaterThan(0)
    expect(within(list).getAllByText(/Read:/).length).toBeGreaterThan(0)
    const selected = within(list)
      .getByText("Welcome to GitHub, rizkyfauziilmi")
      .closest('button[aria-current="true"]')
    expect(selected).not.toBeNull()
  })
})

describe("MailContact", () => {
  it("renders profile links, the email form, and mailto handoff", () => {
    const { container } = render(<MailContact />)

    expect(
      screen.getByRole("heading", { name: "Get in touch" })
    ).toBeInTheDocument()
    expect(screen.getByText("Send a message")).toBeInTheDocument()
    expect(screen.getByLabelText("Name")).toBeInTheDocument()
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByLabelText("Subject")).toBeInTheDocument()
    expect(screen.getByLabelText("Message")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Your name")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("you@example.com")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Send message" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Email" })).toHaveAttribute(
      "href",
      "mailto:rizkyfauziilmi@gmail.com"
    )
    expect(screen.getByText("rizkyfauziilmi@gmail.com")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/rizkyfauziilmi"
    )
    expect(screen.getByRole("button", { name: /LinkedIn/ })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/rizkyfauziilmi"
    )
    expect(screen.getByRole("button", { name: /Instagram/ })).toHaveAttribute(
      "href",
      "https://www.instagram.com/rizkyfauziilmi"
    )
    const whatsapp = screen.getByRole("button", { name: /WhatsApp/ })
    expect(whatsapp).toBeInTheDocument()
    expect(whatsapp).toHaveAttribute("href", "https://wa.me/6289627030604")
    expect(container.querySelector('[fill="#25D366"]')).not.toBeNull()
    expect(container.innerHTML).toContain("url(#Gmail__a)")
    expect(whatsapp).toHaveAttribute("rel", "noreferrer")
    expect(screen.queryByText("foldedll")).not.toBeInTheDocument()
  })
})

describe("MailApp interactions", () => {
  it("filters the inbox with search and clears the query", async () => {
    const user = userEvent.setup()
    render(<MailApp />)

    const search = screen.getByRole("searchbox", { name: "Search mail" })
    await user.type(search, "security")

    const list = screen.getByRole("list", { name: "Inbox message list" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(1)
    expect(
      within(list).getByText("Keep your GitHub account secure")
    ).toBeInTheDocument()
    expect(
      within(list).queryByText("Welcome to Instagram, rizkyfauziilmi")
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(within(list).getAllByRole("listitem")).toHaveLength(6)
  })

  it("updates unread, star, and trash state from the reader and folders", async () => {
    const user = userEvent.setup()
    render(<MailApp />)

    expect(
      screen.getByRole("button", { name: "Inbox, 3 unread" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Mark as read" }))
    expect(
      screen.getByRole("button", { name: "Inbox, 2 unread" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Mark as unread" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Unstar message" }))
    expect(
      screen.getByRole("button", { name: "Star message" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Move to trash" }))
    expect(
      screen.getByRole("button", { name: "Trash, 1 item" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Welcome to LinkedIn, Rizky" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Trash, 1 item" }))
    const trashList = screen.getByRole("list", { name: "Trash message list" })
    expect(
      within(trashList).getByText("Welcome to GitHub, rizkyfauziilmi")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Restore message" }))
    expect(within(trashList).queryByRole("listitem")).not.toBeInTheDocument()
    expect(screen.getByText("No messages")).toBeInTheDocument()
  })

  it("opens the contact view from the folder rail", async () => {
    const user = userEvent.setup()
    render(<MailApp />)

    await user.click(screen.getByRole("button", { name: "Contact" }))

    expect(
      screen.getByRole("heading", { name: "Get in touch" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("searchbox", { name: "Search mail" })
    ).not.toBeInTheDocument()
  })
})
