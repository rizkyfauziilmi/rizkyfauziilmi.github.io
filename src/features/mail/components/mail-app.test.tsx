import { renderToString } from "react-dom/server"
import { beforeEach, describe, expect, it } from "vitest"

import { SidebarProvider } from "@/components/ui/sidebar"
import { MailApp } from "@/features/mail/components/mail-app"
import { MailContact } from "@/features/mail/components/mail-contact"
import { MailList } from "@/features/mail/components/mail-list"
import { MailRail } from "@/features/mail/components/mail-rail"
import { MailReader } from "@/features/mail/components/mail-reader"
import { createInitialMailState } from "@/lib/mail/mail"
import { getMailMessage, MAIL_MESSAGES } from "@/lib/mail/mail-data"
import { useMailStore } from "@/store/mail"

const noop = () => {}

function renderReader(
  message: ReturnType<typeof getMailMessage>,
  flags: Partial<{
    read: boolean
    starred: boolean
    trashed: boolean
  }> = {}
) {
  return renderToString(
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
  beforeEach(() => {
    useMailStore.setState(createInitialMailState())
  })

  it("renders folders, search, the seeded inbox, and the selected email", () => {
    const html = renderToString(<MailApp />)

    expect(html).toContain('aria-label="Mail folders"')
    expect(html).toContain('aria-label="Inbox, 3 unread"')
    expect(html).toContain('aria-label="Unread"')
    expect(html).toContain('aria-label="Starred"')
    expect(html).toContain('aria-label="Trash"')
    expect(html).toContain('aria-label="Contact"')
    expect(html).toContain('aria-label="Search mail"')
    expect(html).toContain('placeholder="Search mail"')
    expect(html).toContain('aria-label="Inbox message list"')

    expect(html).toContain("Welcome to GitHub, rizkyfauziilmi")
    expect(html).toContain("Keep your GitHub account secure")
    expect(html).toContain("Welcome to LinkedIn, Rizky")
    expect(html).toContain("Welcome to Instagram, rizkyfauziilmi")
    expect(html).not.toContain("foldedll")
    expect(html).toContain("Unread: ")
    expect(html).toContain("Read: ")

    expect(html).toContain("Account details")
    expect(html).toContain("Simulated sender")
    expect(html).toContain("No real message was sent.")
    expect(html).toContain("Open Account")
    expect(html).toContain('href="https://github.com/rizkyfauziilmi"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('aria-label="Mark as read"')
    expect(html).not.toContain("<iframe")
  })
})

describe("MailRail", () => {
  it("shows notification badges for unread and trashed counts", () => {
    const html = renderToString(
      <SidebarProvider>
        <MailRail
          folder="inbox"
          unreadCount={1}
          trashedCount={2}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    expect(html).toContain('aria-label="Inbox, 1 unread"')
    expect(html).toContain('aria-label="Trash, 2 items"')
  })

  it("uses a singular label for one trashed message", () => {
    const html = renderToString(
      <SidebarProvider>
        <MailRail
          folder="trash"
          unreadCount={0}
          trashedCount={1}
          onSelectFolder={noop}
        />
      </SidebarProvider>
    )

    expect(html).toContain('aria-label="Trash, 1 item"')
  })
})

describe("MailReader", () => {
  it("renders real account links and read/star action states", () => {
    const html = renderReader(getMailMessage("github-security"), {
      read: true,
      starred: true,
      trashed: true,
    })

    expect(html).toContain("Keep your GitHub account secure")
    expect(html).toContain('aria-label="Unstar message"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-label="Mark as unread"')
    expect(html).toContain('aria-label="Restore message"')
    expect(html).not.toContain('aria-label="Move to trash"')
    expect(html).toContain(
      'aria-label="Open GitHub account (opens in a new tab)"'
    )
    expect(html).toContain('href="https://github.com/rizkyfauziilmi"')
    expect(html).toContain("Open Account")
  })

  it("renders a real account link for every remaining sender", () => {
    const html = renderReader(getMailMessage("instagram-welcome"))

    expect(html).toContain("Welcome to Instagram, rizkyfauziilmi")
    expect(html).not.toContain("Placeholder")
    expect(html).not.toContain("Coming soon")
    expect(html).toContain(
      'aria-label="Open Instagram account (opens in a new tab)"'
    )
    expect(html).toContain('href="https://www.instagram.com/rizkyfauziilmi"')
    expect(html).toContain("Open Account")
    expect(html).toContain('aria-label="Mark as read"')
  })

  it("renders an empty prompt when no message is selected", () => {
    const html = renderReader(null)

    expect(html).toContain("Select a message")
    expect(html).toContain("Choose an email from the list to read it here.")
  })
})

describe("MailList", () => {
  it("renders an empty search state with a clear action", () => {
    const html = renderToString(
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

    expect(html).toContain("Unread message list")
    expect(html).toContain("No messages")
    expect(html).toContain("Try a different search term or clear the search.")
    expect(html).toContain('aria-label="Clear search"')
  })

  it("marks the selected row and unread rows", () => {
    const html = renderToString(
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

    expect(html).toContain('aria-current="true"')
    expect(html).toContain("Unread: ")
    expect(html).toContain("Read: ")
    expect(html).toContain("Welcome to GitHub, rizkyfauziilmi")
    expect(html).toContain("Keep your GitHub account secure")
  })
})

describe("MailContact", () => {
  it("renders profile links, the email form, and mailto handoff", () => {
    const html = renderToString(<MailContact />)

    expect(html).toContain("Get in touch")
    expect(html).toContain("Send a message")
    expect(html).toContain("Name")
    expect(html).toContain("Email")
    expect(html).toContain("Subject")
    expect(html).toContain("Message")
    expect(html).toContain('placeholder="Your name"')
    expect(html).toContain('placeholder="you@example.com"')
    expect(html).toContain("Send message")
    expect(html).toContain('href="mailto:rizkyfauziilmi@gmail.com"')
    expect(html).toContain("rizkyfauziilmi@gmail.com")
    expect(html).toContain('href="https://github.com/rizkyfauziilmi"')
    expect(html).toContain('href="https://www.linkedin.com/in/rizkyfauziilmi"')
    expect(html).toContain('href="https://www.instagram.com/rizkyfauziilmi"')
    expect(html).toContain("WhatsApp")
    expect(html).toContain('href="https://wa.me/6289627030604"')
    expect(html).toContain('fill="#25D366"')
    expect(html).toContain("url(#Gmail__a)")
    expect(html).toContain('rel="noreferrer"')
    expect(html).not.toContain("foldedll")
  })
})
