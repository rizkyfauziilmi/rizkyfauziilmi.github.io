// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { BrowserToolbar } from "@/features/browser/components/shell/browser-toolbar"
import { buildSearchUrl, KSE_HOME_URL } from "@/lib/browser/browser"
import { useBrowserStore } from "@/store/browser"

const WINDOW_ID = "window-1"
const FIRST = buildSearchUrl("nida")
const SECOND = "https://nida.kse.com"

function seedHistory() {
  useBrowserStore.getState().ensureSession(WINDOW_ID)
  useBrowserStore.getState().navigate(WINDOW_ID, FIRST)
  useBrowserStore.getState().navigate(WINDOW_ID, SECOND)
}

function currentUrl() {
  return useBrowserStore.getState().sessions[WINDOW_ID].tabs[0].url
}

describe("BrowserToolbar", () => {
  it("navigates history, home, reload, and selects the address on focus", async () => {
    seedHistory()
    const onReload = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(
      <BrowserToolbar
        windowId={WINDOW_ID}
        tabId="tab-1"
        url={SECOND}
        canGoBack
        canGoForward={false}
        onReload={onReload}
      />
    )

    const back = screen.getByRole("button", { name: "Back" })
    const forward = screen.getByRole("button", { name: "Forward" })
    expect(back).toBeEnabled()
    expect(forward).toBeDisabled()

    await user.click(back)
    expect(currentUrl()).toBe(FIRST)
    rerender(
      <BrowserToolbar
        windowId={WINDOW_ID}
        tabId="tab-1"
        url={FIRST}
        canGoBack
        canGoForward
        onReload={onReload}
      />
    )
    expect(screen.getByRole("button", { name: "Forward" })).toBeEnabled()
    await user.click(screen.getByRole("button", { name: "Forward" }))
    expect(currentUrl()).toBe(SECOND)

    await user.click(screen.getByRole("button", { name: "Reload" }))
    expect(onReload).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Home" }))
    expect(currentUrl()).toBe(KSE_HOME_URL)
    expect(useBrowserStore.getState().loads[WINDOW_ID]["tab-1"].revision).toBe(
      5
    )
    rerender(
      <BrowserToolbar
        windowId={WINDOW_ID}
        tabId="tab-1"
        url={KSE_HOME_URL}
        canGoBack
        canGoForward
        onReload={onReload}
      />
    )

    const address = screen.getByLabelText("Address bar") as HTMLInputElement
    expect(address).toHaveValue(KSE_HOME_URL)
    fireEvent.focus(address)
    expect(address.selectionStart).toBe(0)
    expect(address.selectionEnd).toBe(KSE_HOME_URL.length)
  })

  it("submits address bar searches and navigates to typed addresses", async () => {
    useBrowserStore.getState().ensureSession(WINDOW_ID)
    const user = userEvent.setup()
    const { rerender } = render(
      <BrowserToolbar
        windowId={WINDOW_ID}
        tabId="tab-1"
        url={KSE_HOME_URL}
        canGoBack={false}
        canGoForward={false}
        onReload={vi.fn()}
      />
    )
    const address = screen.getByLabelText("Address bar")

    await user.type(address, "  nida   prayer ")
    fireEvent.submit(address.closest("form")!)
    const searchUrl = buildSearchUrl("nida prayer")
    await waitFor(() => {
      expect(currentUrl()).toBe(searchUrl)
    })
    expect(address).toHaveValue(searchUrl)

    rerender(
      <BrowserToolbar
        windowId={WINDOW_ID}
        tabId="tab-1"
        url={searchUrl}
        canGoBack
        canGoForward={false}
        onReload={vi.fn()}
      />
    )
    const updatedAddress = screen.getByLabelText("Address bar")
    expect(updatedAddress).toHaveValue(searchUrl)

    await user.clear(updatedAddress)
    await user.type(updatedAddress, "nida.kse.com")
    fireEvent.submit(updatedAddress.closest("form")!)
    await waitFor(() => {
      expect(currentUrl()).toBe(SECOND)
    })
    expect(updatedAddress).toHaveValue(SECOND)
  })
})
