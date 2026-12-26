// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"

import { BrowserOffline } from "@/features/browser/components/pages/browser-offline"
import { useBrowserStore } from "@/store/browser"

describe("BrowserOffline", () => {
  it("creates a session and reuses the browser chrome with the offline Snake page", async () => {
    const windowId = "offline-browser"
    render(<BrowserOffline windowId={windowId} />)

    expect(await screen.findByText("KSE network offline")).toBeInTheDocument()
    expect(screen.getByText("Feeling bored?")).toBeInTheDocument()
    expect(screen.getByLabelText("Address bar")).toBeInTheDocument()
    expect(useBrowserStore.getState().sessions[windowId]).toBeDefined()
  })

  it("keeps an existing session visible while forced offline", async () => {
    const windowId = "existing-offline-browser"
    useBrowserStore.getState().ensureSession(windowId)
    render(<BrowserOffline windowId={windowId} />)

    expect(await screen.findByText("KSE network offline")).toBeInTheDocument()
    expect(useBrowserStore.getState().loads[windowId]).toBeDefined()
  })
})
