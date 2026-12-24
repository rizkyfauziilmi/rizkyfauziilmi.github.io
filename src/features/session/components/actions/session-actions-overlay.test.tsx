import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import {
  SessionActionsOverlay,
  toggleConfirmation,
} from "@/features/session/components/actions/session-actions-overlay"
import { MACHINE, USER } from "@/lib/session/profile"

const noop = () => {}

function renderOverlay(open: boolean) {
  return renderToString(
    <SessionActionsOverlay
      open={open}
      onOpenChange={noop}
      onLock={noop}
      onLogout={noop}
      onShutdown={noop}
    />
  )
}

describe("SessionActionsOverlay", () => {
  it("renders the session cards, account clock, and keyboard hints", () => {
    const html = renderOverlay(true)

    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('aria-label="Session actions"')
    expect(html).toContain(">Session</h2>")
    expect(html).toContain(`${USER.username}@${MACHINE.hostname}`)
    expect(html).toMatch(/\d{1,2}:\d{2} (AM|PM)/)
    expect(html).toContain('aria-label="Lock"')
    expect(html).toContain("Secure session")
    expect(html).toContain('aria-label="Logout"')
    expect(html).toContain("End current session")
    expect(html).toContain('aria-label="Shutdown"')
    expect(html).toContain("Power off system")
    expect(html).toContain("[Esc]")
    expect(html).toContain("Cancel")
    expect(html).toContain("[L]")
    expect(html).toContain("[O]")
    expect(html).toContain("[S]")
  })

  it("renders nothing when closed", () => {
    expect(renderOverlay(false)).toBe("")
  })

  it("toggles confirmation between logout and shutdown before running", () => {
    expect(toggleConfirmation(null, "logout")).toEqual({
      pending: "logout",
      confirmed: false,
    })
    expect(toggleConfirmation("logout", "logout")).toEqual({
      pending: null,
      confirmed: true,
    })
    expect(toggleConfirmation("logout", "shutdown")).toEqual({
      pending: "shutdown",
      confirmed: false,
    })
    expect(toggleConfirmation("shutdown", "logout")).toEqual({
      pending: "logout",
      confirmed: false,
    })
    expect(toggleConfirmation("shutdown", "shutdown")).toEqual({
      pending: null,
      confirmed: true,
    })
  })
})
