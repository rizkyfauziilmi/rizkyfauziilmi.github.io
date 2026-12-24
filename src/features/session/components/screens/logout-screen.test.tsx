import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { LogoutScreen } from "@/features/session/components/screens/logout-screen"
import { getInitials } from "@/lib/common/initials"
import { USER } from "@/lib/session/profile"

describe("LogoutScreen", () => {
  it("renders only user selection items with the shadcn Item primitive", () => {
    const html = renderToString(<LogoutScreen />)
    const dialogTag = html.match(/<div role="dialog"[^>]*>/)?.[0] ?? ""
    const buttonClass = html.match(
      /<button[^>]*aria-label="Sign in as [^"]*"[^>]*class="([^"]*)"/
    )?.[1]

    expect(dialogTag).not.toBe("")
    expect(dialogTag).not.toContain("opacity")
    expect(html).toContain("Choose a user")
    expect(html).toContain(USER.name)
    expect(html).toContain('data-slot="item-group"')
    expect(html).toContain('data-slot="item"')
    expect(html).toContain('data-slot="avatar"')
    expect(html).toContain(getInitials(USER.name))
    expect(buttonClass).toContain("h-auto")
    expect(buttonClass).not.toMatch(/(^|\s)h-8(\s|$)/)
    expect(html).toContain('aria-label="Shut down"')
    expect(html).toContain(`aria-label="Sign in as ${USER.name}"`)
    expect(html).not.toContain('placeholder="Password"')
    expect(html).not.toContain('aria-label="Password"')
  })
})
