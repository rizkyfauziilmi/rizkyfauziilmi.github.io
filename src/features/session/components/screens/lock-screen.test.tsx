import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { LockScreen } from "@/features/session/components/screens/lock-screen"
import { getInitials } from "@/lib/common/initials"
import { USER } from "@/lib/session/profile"

describe("LockScreen", () => {
  it("renders the lock screen with the user avatar, name, and password input", () => {
    const html = renderToString(<LockScreen user={USER} />)
    const unescapedHtml = html.replaceAll("&#x27;", "'")
    const dialogTag = html.match(/<div role="dialog"[^>]*>/)?.[0] ?? ""

    expect(dialogTag).not.toBe("")
    expect(dialogTag).not.toContain("opacity")
    expect(html).toContain(USER.name)
    expect(html).toContain(USER.role)
    expect(html).toContain('data-slot="avatar"')
    expect(html).toContain(getInitials(USER.name))
    expect(html).toContain('data-slot="input-group"')
    expect(html).toContain('data-variant="glass"')
    expect(html).toContain('data-slot="input-group-control"')
    expect(html).toContain('data-slot="input-group-addon"')
    expect(html).toContain('data-slot="button"')
    expect(html).toContain('placeholder="Password"')
    expect(html).toContain('aria-label="Password"')
    expect(html).toContain('type="password"')
    expect(html).toContain('aria-label="Show password"')
    expect(html).toContain('aria-label="Fingerprint not active yet"')
    expect(html).toMatch(
      /<button[^>]*disabled=""[^>]*aria-label="Fingerprint not active yet"/
    )
    expect(html).toContain("Fingerprint not active yet — press Enter to unlock")
    expect(unescapedHtml).toContain(`Hint: ${USER.lockScreen.hint}`)
    expect(html).not.toContain("Incorrect password")
    expect(html).not.toContain("Touch sensor or press Enter")
    expect(html).not.toContain('aria-label="Unlock"')
    expect(html).toContain("Choose user")
    expect(html).toContain('aria-label="Shut down"')
    expect(html).not.toContain("Choose a user")
  })
})
