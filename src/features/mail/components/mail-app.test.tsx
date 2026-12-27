// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SidebarProvider } from "@/components/ui/sidebar"
import { MailApp } from "@/features/mail/components/mail-app"
import { MailContact } from "@/features/mail/components/mail-contact"
import { MailList } from "@/features/mail/components/mail-list"
import { MailRail } from "@/features/mail/components/mail-rail"
import { MailReader } from "@/features/mail/components/mail-reader"
import { createInitialMailState } from "@/lib/mail/mail"
import { getMailMessage, MAIL_MESSAGES } from "@/lib/mail/mail-data"
import { useMailStore } from "@/store/mail"
import { useSettingsStore } from "@/store/settings"

const noop = () => {}

function renderReader(
  message: ReturnType<typeof getMailMessage>,
  flags: Partial<{
    read: boolean
    starred: boolean
    trashed: boolean
    offline: boolean
  }> = {}
) {
  return render(
    <MailReader
      message={message}
      offline={flags.offline ?? false}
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

  it("shows offline mode and disables reader actions", () => {
    renderReader(getMailMessage("github-security"), {
      read: true,
      starred: true,
      trashed: true,
      offline: true,
    })

    expect(screen.getByText("Offline mode")).toBeInTheDocument()
    expect(
      screen.getByText(
        /Cached messages stay readable, but read, star, and trash actions/
      )
    ).toBeInTheDocument()
    expect(screen.getAllByText("Offline").length).toBeGreaterThan(0)

    const markRead = screen.getByRole("button", { name: "Mark as unread" })
    const star = screen.getByRole("button", { name: "Unstar message" })
    const restore = screen.getByRole("button", { name: "Restore message" })
    for (const button of [markRead, star, restore]) {
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute(
        "title",
        "Connect to Wi-Fi to use this action"
      )
    }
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
        offline={false}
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
        offline={false}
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
    const { container } = render(<MailContact offline={false} />)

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

  it("clears the selection when a search has no matches", async () => {
    const user = userEvent.setup()
    render(<MailApp />)

    await user.type(
      screen.getByRole("searchbox", { name: "Search mail" }),
      "zzz"
    )

    expect(screen.getByText("No messages")).toBeInTheDocument()
    expect(screen.getByText("Select a message")).toBeInTheDocument()
  })

  it("starts without a selected message when every inbox message is trashed", () => {
    useMailStore.setState({
      trashedIds: MAIL_MESSAGES.map((message) => message.id),
    })
    render(<MailApp />)

    expect(screen.getByText("Your inbox is empty.")).toBeInTheDocument()
    expect(screen.getByText("Select a message")).toBeInTheDocument()
  })

  it("advances selection when a selected message is trashed and keeps trash selection aligned", async () => {
    const user = userEvent.setup()
    const { unmount } = render(<MailApp />)

    act(() => {
      useMailStore.getState().trashMessage("github-welcome")
    })
    expect(
      screen.getByRole("heading", { name: "Welcome to LinkedIn, Rizky" })
    ).toBeInTheDocument()
    unmount()

    useMailStore.getState().restoreMessage("github-welcome")
    useMailStore.getState().trashMessage("github-security")
    render(<MailApp />)
    await user.click(screen.getByRole("button", { name: "Trash, 1 item" }))
    expect(
      screen.getByRole("heading", { name: "Keep your GitHub account secure" })
    ).toBeInTheDocument()

    act(() => {
      useMailStore.getState().restoreMessage("github-security")
    })
    expect(screen.getByText("Select a message")).toBeInTheDocument()
  })
})

describe("MailRail menus and clipboard", () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(
    navigator,
    "clipboard"
  )

  afterEach(() => {
    vi.useRealTimers()
    if (originalClipboard) {
      Object.defineProperty(navigator, "clipboard", originalClipboard)
    } else {
      Reflect.deleteProperty(navigator, "clipboard")
    }
  })

  function setClipboard(writeText: () => Promise<void>) {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    })
  }

  async function openProfileMenu(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: "Profile menu" }))
  }

  async function waitForMenuToClose() {
    await waitFor(() => {
      expect(
        screen.queryByRole("menuitem", { name: "Copy email" })
      ).not.toBeInTheDocument()
    })
  }

  it("copies the contact email from the profile menu and resets the label", async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    setClipboard(writeText)
    render(
      <SidebarProvider>
        <MailRail
          folder="inbox"
          unreadCount={0}
          trashedCount={0}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    await openProfileMenu(user)
    expect(
      await screen.findByRole("menuitem", { name: /GitHub/ })
    ).toHaveAttribute("href", "https://github.com/rizkyfauziilmi")

    await user.click(
      await screen.findByRole("menuitem", { name: "Copy email" })
    )
    expect(writeText).toHaveBeenCalledWith("rizkyfauziilmi@gmail.com")
    await waitForMenuToClose()

    await openProfileMenu(user)
    expect(
      await screen.findByRole("menuitem", { name: "Email copied" })
    ).toBeInTheDocument()

    await waitFor(
      () => {
        expect(
          screen.getByRole("menuitem", { name: "Copy email" })
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )
  })

  it("opens the contact view from the profile menu and handles clipboard failures", async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockRejectedValue(new Error("denied"))
    setClipboard(writeText)
    const onSelectFolder = vi.fn()
    render(
      <SidebarProvider>
        <MailRail
          folder="inbox"
          unreadCount={0}
          trashedCount={0}
          onSelectFolder={onSelectFolder}
        />
      </SidebarProvider>
    )

    await openProfileMenu(user)
    await user.click(await screen.findByRole("menuitem", { name: "Contact" }))
    expect(onSelectFolder).toHaveBeenCalledWith("contact")
    await waitForMenuToClose()

    await openProfileMenu(user)
    await user.click(
      await screen.findByRole("menuitem", { name: "Copy email" })
    )
    expect(writeText).toHaveBeenCalled()
    await waitForMenuToClose()

    await openProfileMenu(user)
    expect(
      await screen.findByRole("menuitem", { name: "Copy email" })
    ).toBeInTheDocument()
  })

  it("clears the previous copy timeout when copying again before it resets", async () => {
    const user = userEvent.setup()
    setClipboard(vi.fn().mockResolvedValue(undefined))
    render(
      <SidebarProvider>
        <MailRail
          folder="inbox"
          unreadCount={0}
          trashedCount={0}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    await openProfileMenu(user)
    await user.click(
      await screen.findByRole("menuitem", { name: "Copy email" })
    )
    await waitForMenuToClose()

    const clearTimeoutSpy = vi.spyOn(window, "clearTimeout")
    await openProfileMenu(user)
    await user.click(
      await screen.findByRole("menuitem", { name: "Email copied" })
    )
    expect(clearTimeoutSpy).toHaveBeenCalled()
    clearTimeoutSpy.mockRestore()
  })

  it("clears a pending copy timeout on unmount", async () => {
    const user = userEvent.setup()
    setClipboard(vi.fn().mockResolvedValue(undefined))
    const setTimeoutSpy = vi.spyOn(window, "setTimeout")
    const clearTimeoutSpy = vi.spyOn(window, "clearTimeout")
    const { unmount } = render(
      <SidebarProvider>
        <MailRail
          folder="inbox"
          unreadCount={0}
          trashedCount={0}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    await openProfileMenu(user)
    await user.click(
      await screen.findByRole("menuitem", { name: "Copy email" })
    )
    await waitFor(() => {
      expect(setTimeoutSpy).toHaveBeenCalled()
    })
    const timerId = setTimeoutSpy.mock.results.find(
      (result) => typeof result.value === "number"
    )?.value
    unmount()
    if (typeof timerId === "number") {
      expect(clearTimeoutSpy).toHaveBeenCalledWith(timerId)
    }
    setTimeoutSpy.mockRestore()
    clearTimeoutSpy.mockRestore()
  })
})

describe("MailList empty states and interactions", () => {
  it.each([
    ["unread", "You are all caught up. New unread messages will appear here."],
    ["starred", "Star an email from the reader to keep it here."],
    ["trash", "Messages you move to trash will appear here."],
    ["inbox", "Your inbox is empty."],
  ] as const)("renders the %s empty copy", (folder, copy) => {
    render(
      <MailList
        folder={folder}
        query=""
        messages={[]}
        selectedId={null}
        mailState={createInitialMailState()}
        offline={false}
        onQueryChange={noop}
        onSelect={noop}
      />
    )

    expect(screen.getByText(copy)).toBeInTheDocument()
  })

  it("updates and clears the search query and selects rows", async () => {
    const user = userEvent.setup()
    const onQueryChange = vi.fn()
    const onSelect = vi.fn()
    render(
      <MailList
        folder="inbox"
        query="sec"
        messages={[MAIL_MESSAGES[0]]}
        selectedId={null}
        mailState={createInitialMailState()}
        offline={false}
        onQueryChange={onQueryChange}
        onSelect={onSelect}
      />
    )

    await user.click(
      screen.getByRole("button", { name: /Welcome to GitHub, rizkyfauziilmi/ })
    )
    expect(onSelect).toHaveBeenCalledWith(MAIL_MESSAGES[0]?.id)

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onQueryChange).toHaveBeenCalledWith("")
  })
})

describe("MailApp reader navigation", () => {
  it("selects a row, marks it read, toggles read state, and returns to the list", async () => {
    const user = userEvent.setup()
    render(<MailApp />)

    const linkedinSubject = screen.getByText("Welcome to LinkedIn, Rizky")
    await user.click(linkedinSubject)
    expect(
      screen.getByRole("button", { name: "Inbox, 2 unread" })
    ).toBeInTheDocument()

    expect(
      screen.getByRole("heading", { name: "Welcome to LinkedIn, Rizky" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Mark as unread" }))
    expect(
      screen.getByRole("button", { name: "Inbox, 3 unread" })
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Mark as read" }))
    expect(
      screen.getByRole("button", { name: "Inbox, 2 unread" })
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Back to message list" })
    )

    // Re-select an already-read message: markRead is not called again.
    await user.click(screen.getByText("Keep your GitHub account secure"))
    expect(
      screen.getByRole("button", { name: "Inbox, 2 unread" })
    ).toBeInTheDocument()
  })
})

describe("MailApp offline mode", () => {
  function setOffline() {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
  }

  function setOnline() {
    useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
  }

  it("shows an offline badge, keeps cached mail browsable, and disables reader actions", async () => {
    const user = userEvent.setup()
    setOffline()
    render(<MailApp />)

    expect(screen.getAllByText("Offline").length).toBeGreaterThan(0)
    expect(screen.getByText("Offline mode")).toBeInTheDocument()
    expect(
      screen.getByText(
        /Cached messages stay readable, but read, star, and trash actions/
      )
    ).toBeInTheDocument()

    const markRead = screen.getByRole("button", { name: "Mark as read" })
    expect(markRead).toBeDisabled()
    expect(markRead).toHaveAttribute(
      "title",
      "Connect to Wi-Fi to use this action"
    )
    expect(
      screen.getByRole("button", { name: "Unstar message" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Move to trash" })).toBeDisabled()

    // Cached search and folder navigation keep working offline.
    await user.type(
      screen.getByRole("searchbox", { name: "Search mail" }),
      "security"
    )
    const list = screen.getByRole("list", { name: "Inbox message list" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(1)
    await user.click(screen.getByRole("button", { name: "Clear search" }))

    // Opening an unread cached message offline does not mark it read.
    await user.click(screen.getByText("Welcome to LinkedIn, Rizky"))
    expect(
      screen.getByRole("heading", { name: "Welcome to LinkedIn, Rizky" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Inbox, 3 unread" })
    ).toBeInTheDocument()
    expect(useMailStore.getState().readIds).not.toContain("linkedin-welcome")

    // Reconnecting removes offline indicators and re-enables actions.
    act(() => setOnline())
    expect(screen.queryByText("Offline mode")).not.toBeInTheDocument()
    expect(screen.queryByText("Offline")).not.toBeInTheDocument()
    const enableMarkRead = screen.getByRole("button", {
      name: "Mark as read",
    })
    expect(enableMarkRead).toBeEnabled()
    await user.click(enableMarkRead)
    expect(
      screen.getByRole("button", { name: "Inbox, 2 unread" })
    ).toBeInTheDocument()
  })

  it("marks the contact view offline and disables sending", async () => {
    const user = userEvent.setup()
    setOffline()
    render(<MailApp />)

    await user.click(screen.getByRole("button", { name: "Contact" }))

    expect(
      screen.getByTitle("Offline mode: sending messages is disabled")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Connect to Wi-Fi to send a message.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled()
  })
})
