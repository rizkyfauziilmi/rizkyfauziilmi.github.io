// @vitest-environment jsdom
import * as React from "react"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AppDrawer } from "@/features/dock/components/app-drawer"
import { APPS, type AppId } from "@/lib/window/apps"
import { useWindowStore } from "@/store/windows"

const pinnedOrder: AppId[] = ["browser", "finder", "terminal", "code", "mail"]

function Harness({
  onPin = vi.fn(),
  onUnpin = vi.fn(),
}: {
  onPin?: (appId: AppId) => void
  onUnpin?: (appId: AppId) => void
}) {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open drawer
      </button>
      <AppDrawer
        open={open}
        onOpenChange={setOpen}
        pinnedOrder={pinnedOrder}
        onPin={onPin}
        onUnpin={onUnpin}
      />
    </>
  )
}

describe("AppDrawer", () => {
  beforeEach(() => {
    useWindowStore.getState().resetWindows()
  })

  it("lists every app in Command and opens the selected app", async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const dialog = screen.getByRole("dialog", { name: "Applications" })
    const list = within(dialog).getByRole("listbox", { name: "Applications" })
    expect(
      within(list)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(APPS.map((app) => app.label))

    await user.click(within(list).getByRole("option", { name: "Settings" }))
    expect(
      Object.values(useWindowStore.getState().windows).map((win) => win.appId)
    ).toEqual(["settings"])
    expect(
      screen.queryByRole("dialog", { name: "Applications" })
    ).not.toBeInTheDocument()
  })

  it("filters apps from the Command input and opens with the keyboard", async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const dialog = screen.getByRole("dialog", { name: "Applications" })
    const input = within(dialog).getByPlaceholderText("Search apps...")
    await user.type(input, "set")

    await waitFor(() => {
      expect(
        within(dialog).queryByRole("option", { name: "Library" })
      ).not.toBeInTheDocument()
    })
    expect(
      within(dialog).getByRole("option", { name: "Settings" })
    ).toBeInTheDocument()

    await user.keyboard("{Enter}")
    expect(
      Object.values(useWindowStore.getState().windows).map((win) => win.appId)
    ).toEqual(["settings"])
    expect(
      screen.queryByRole("dialog", { name: "Applications" })
    ).not.toBeInTheDocument()
  })

  it("closes the drawer after every context menu action", async () => {
    const user = userEvent.setup()
    const onPin = vi.fn()
    const onUnpin = vi.fn()
    render(<Harness onPin={onPin} onUnpin={onUnpin} />)

    const reopen = async () => {
      await user.click(screen.getByRole("button", { name: "Open drawer" }))
      return screen.findByRole("dialog", { name: "Applications" })
    }
    const expectClosed = () =>
      expect(
        screen.queryByRole("dialog", { name: "Applications" })
      ).not.toBeInTheDocument()

    let dialog = screen.getByRole("dialog", { name: "Applications" })
    const settings = within(dialog).getByRole("option", { name: "Settings" })
    fireEvent.contextMenu(settings)
    expect(
      await screen.findByRole("menuitem", { name: "New Window" })
    ).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="context-menu-positioner"]')
    ).toHaveClass("z-[250]")
    expect(
      screen.queryByRole("menuitem", { name: "Quit Window" })
    ).not.toBeInTheDocument()
    await user.click(
      await screen.findByRole("menuitem", { name: "Pin to Dock" })
    )
    expect(onPin).toHaveBeenCalledWith("settings")
    expectClosed()

    dialog = await reopen()
    fireEvent.contextMenu(
      within(dialog).getByRole("option", { name: "Finder" })
    )
    await user.click(
      await screen.findByRole("menuitem", { name: "Unpin from Dock" })
    )
    expect(onUnpin).toHaveBeenCalledWith("finder")
    expectClosed()

    dialog = await reopen()
    const finder = within(dialog).getByRole("option", { name: "Finder" })
    fireEvent.contextMenu(finder)
    await user.click(
      await screen.findByRole("menuitem", { name: "New Window" })
    )
    expect(
      Object.values(useWindowStore.getState().windows).map((win) => win.appId)
    ).toEqual(["finder"])
    expectClosed()

    dialog = await reopen()
    fireEvent.contextMenu(
      within(dialog).getByRole("option", { name: "Finder" })
    )
    await user.click(
      await screen.findByRole("menuitem", { name: "Quit Window" })
    )
    expect(useWindowStore.getState().windows).toEqual({})
    expectClosed()

    act(() => {
      useWindowStore.getState().openWindow("library")
    })
    dialog = await reopen()
    fireEvent.contextMenu(
      within(dialog).getByRole("option", { name: "Library" })
    )
    expect(
      await screen.findByRole("menuitem", { name: "Quit Window" })
    ).toBeInTheDocument()
  })

  it("omits pin actions for Viewer in the app context menu", async () => {
    render(<Harness />)

    const dialog = screen.getByRole("dialog", { name: "Applications" })
    fireEvent.contextMenu(
      within(dialog).getByRole("option", { name: "Viewer" })
    )
    expect(
      await screen.findByRole("menuitem", { name: "New Window" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: "Pin to Dock" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: "Unpin from Dock" })
    ).not.toBeInTheDocument()
  })

  it("closes from the dialog close button", async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(
      screen.queryByRole("dialog", { name: "Applications" })
    ).not.toBeInTheDocument()
  })
})
