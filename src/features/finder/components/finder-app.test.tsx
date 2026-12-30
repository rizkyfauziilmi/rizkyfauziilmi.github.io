// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { FinderApp } from "@/features/finder/components/finder-app"
import { HOME_PATH } from "@/lib/filesystem/filesystem"
import { useFinderStore } from "@/store/finder"
import { useViewerStore } from "@/store/viewer"
import { useWindowStore } from "@/store/windows"

const windowId = "window-1"
const DOCS = `${HOME_PATH}/Documents`
const SKILLS = `${HOME_PATH}/skills`
const README = `${HOME_PATH}/README.md`

function session(id = windowId) {
  return useFinderStore.getState().sessions[id]
}

async function renderFinder(id = windowId) {
  const view = render(<FinderApp windowId={id} />)
  await act(async () => {})
  return view
}

function placesNav() {
  return screen.getByRole("navigation", { name: "Places" })
}

function locationInput() {
  return screen.getByRole("combobox", { name: "Location" })
}

describe("FinderApp", () => {
  it("browses folders with sidebar, toolbar history, location bar, and items", async () => {
    const user = userEvent.setup()
    await renderFinder()

    expect(session()).toMatchObject({
      path: HOME_PATH,
      history: [HOME_PATH],
      historyIndex: 0,
    })
    expect(
      within(placesNav()).getByRole("button", { name: "Home" })
    ).toHaveAttribute("aria-current", "page")
    expect(
      within(screen.getByRole("list", { name: "Folder contents" }))
        .getAllByRole("listitem")
        .map((item) =>
          within(item).getByRole("button").getAttribute("aria-label")
        )
    ).toEqual(["Documents", "skills", "profile.ts", "README.md", "skills.json"])

    const back = screen.getByRole("button", { name: "Back" })
    const forward = screen.getByRole("button", { name: "Forward" })
    const up = screen.getByRole("button", { name: "Up" })
    expect(back).toBeDisabled()
    expect(forward).toBeDisabled()
    expect(up).toBeEnabled()

    await user.click(
      within(placesNav()).getByRole("button", { name: "Documents" })
    )
    expect(session()).toMatchObject({ path: DOCS, historyIndex: 1 })
    expect(locationInput()).toHaveValue(DOCS)
    expect(screen.getByRole("button", { name: "cv.pdf" })).toBeInTheDocument()
    expect(back).toBeEnabled()
    expect(forward).toBeDisabled()

    await user.dblClick(screen.getByRole("button", { name: "cv.pdf" }))
    const viewerWindows = Object.values(useWindowStore.getState().windows)
    expect(viewerWindows).toHaveLength(1)
    expect(viewerWindows[0]).toMatchObject({
      appId: "viewer",
      title: "cv.pdf",
    })
    expect(useViewerStore.getState().sessions[viewerWindows[0].id]).toEqual({
      path: `${DOCS}/cv.pdf`,
    })
    expect(session()?.path).toBe(DOCS)

    await user.click(back)
    expect(session()?.path).toBe(HOME_PATH)
    expect(forward).toBeEnabled()
    await user.click(forward)
    expect(session()?.path).toBe(DOCS)
    await user.click(up)
    expect(session()?.path).toBe(HOME_PATH)
    expect(locationInput()).toHaveValue(HOME_PATH)

    await user.click(within(placesNav()).getByRole("button", { name: "/etc" }))
    expect(session()?.path).toBe("/etc")
    expect(screen.getByRole("button", { name: "hostname" })).toBeInTheDocument()
    await user.click(up)
    expect(session()?.path).toBe("/")
    expect(up).toBeDisabled()
    expect(screen.getByRole("button", { name: "etc" })).toBeInTheDocument()

    await user.click(within(placesNav()).getByRole("button", { name: "Home" }))
    const documents = within(
      screen.getByRole("list", { name: "Folder contents" })
    ).getByRole("button", { name: "Documents" })
    documents.focus()
    fireEvent.keyDown(documents, { key: "Enter" })
    expect(session()?.path).toBe(DOCS)
    await user.click(within(placesNav()).getByRole("button", { name: "/opt" }))
    expect(session()?.path).toBe("/opt")
    expect(screen.getByText("This folder is empty")).toBeInTheDocument()

    await user.click(within(placesNav()).getByRole("button", { name: "Home" }))
    const readme = screen.getByRole("button", { name: "README.md" })
    await user.click(readme)
    expect(session()?.selection).toBe(README)
    expect(readme).toHaveAttribute("aria-current", "true")
    fireEvent.keyDown(readme, { key: "Enter" })
    expect(
      Object.values(useWindowStore.getState().windows).at(-1)
    ).toMatchObject({ appId: "viewer", title: "README.md" })
  })

  it("switches between grid and list layouts per window", async () => {
    const user = userEvent.setup()
    await renderFinder()
    await renderFinder("window-2")

    await user.click(screen.getAllByRole("button", { name: "List view" })[0])
    expect(session()?.viewMode).toBe("list")
    expect(session("window-2")?.viewMode).toBe("grid")
    expect(
      within(
        screen.getAllByRole("list", { name: "Folder contents" })[0]
      ).getAllByText("markdown").length
    ).toBeGreaterThan(0)

    await user.click(screen.getAllByRole("button", { name: "List view" })[0])
    expect(session()?.viewMode).toBe("list")
  })

  it("navigates and opens files from the location bar with suggestions and errors", async () => {
    const user = userEvent.setup()
    await renderFinder()

    const input = locationInput()
    expect(input).toHaveValue(HOME_PATH)
    await user.clear(input)
    await user.type(input, "skills")
    expect(
      await screen.findByRole("option", { name: `${SKILLS}/frontend.json` })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("option", { name: `${SKILLS}/backend.yaml` })
    ).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, "~/Doc")
    await user.click(await screen.findByRole("option", { name: DOCS }))
    expect(session()?.path).toBe(DOCS)

    await user.clear(input)
    await user.type(input, "~")
    input.focus()
    await user.keyboard("{Enter}")
    expect(session()?.path).toBe(HOME_PATH)

    await user.clear(input)
    await user.type(input, "Documents")
    input.focus()
    await user.keyboard("{Enter}")
    expect(session()?.path).toBe(DOCS)

    await user.clear(input)
    await user.type(input, "/etc")
    input.focus()
    await user.keyboard("{Enter}")
    expect(session()?.path).toBe("/etc")
    expect(screen.getByRole("button", { name: "hostname" })).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, "/missing")
    input.focus()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Path not found: /missing"
    )
    expect(session()?.path).toBe("/etc")

    await user.clear(input)
    input.focus()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a path to open.")
    expect(session()?.path).toBe("/etc")

    await user.clear(input)
    await user.type(input, "~/documents/CV.PDF")
    input.focus()
    await user.keyboard("{Enter}")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(
      Object.values(useWindowStore.getState().windows).at(-1)
    ).toMatchObject({ appId: "viewer", title: "cv.pdf" })
    expect(session()?.path).toBe("/etc")
    expect(input).toHaveValue("/etc")
  })

  it("opens the empty read-only Trash view from the System sidebar", async () => {
    const user = userEvent.setup()
    await renderFinder()

    const trash = within(placesNav()).getByRole("button", { name: "Trash" })
    await user.click(trash)

    expect(session()?.path).toBe("/Trash")
    expect(trash).toHaveAttribute("aria-current", "page")
    expect(screen.getByText("Trash is empty")).toBeInTheDocument()
    expect(
      screen.getByText(/cannot be deleted or moved to Trash/i)
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("list", { name: "Folder contents" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "New folder" })
    ).not.toBeInTheDocument()
    expect(locationInput()).toHaveValue("/Trash")
  })

  it("shows read-only warnings for toolbar and context-menu write actions", async () => {
    const user = userEvent.setup()
    await renderFinder()

    await user.click(screen.getByRole("button", { name: "New folder" }))
    let dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText("Read-only file system")
    ).toBeInTheDocument()
    expect(dialog).toHaveTextContent("New folder")
    await user.click(within(dialog).getByRole("button", { name: "Close" }))
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()

    fireEvent.contextMenu(
      within(screen.getByRole("list", { name: "Folder contents" })).getByRole(
        "button",
        { name: "Documents" }
      )
    )
    await user.click(await screen.findByRole("menuitem", { name: "Open" }))
    expect(session()?.path).toBe(DOCS)

    await user.click(within(placesNav()).getByRole("button", { name: "Home" }))
    fireEvent.contextMenu(screen.getByRole("button", { name: "README.md" }))
    expect(session()?.selection).toBe(README)
    await user.click(await screen.findByRole("menuitem", { name: "Rename" }))
    dialog = await screen.findByRole("alertdialog")
    expect(dialog).toHaveTextContent("Rename README.md")
    await user.click(within(dialog).getByRole("button", { name: "Close" }))

    fireEvent.contextMenu(screen.getByRole("button", { name: "README.md" }))
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }))
    dialog = await screen.findByRole("alertdialog")
    expect(dialog).toHaveTextContent("Delete README.md")
    await user.click(within(dialog).getByRole("button", { name: "Close" }))

    await user.click(within(placesNav()).getByRole("button", { name: "/opt" }))
    fireEvent.contextMenu(screen.getByText("This folder is empty"))
    await user.click(await screen.findByRole("menuitem", { name: "New file" }))
    dialog = await screen.findByRole("alertdialog")
    expect(dialog).toHaveTextContent("New file")
    fireEvent.keyDown(dialog, { key: "Escape" })
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("updates the location bar when going Up from a content-opened folder", async () => {
    const user = userEvent.setup()
    await renderFinder()

    await user.dblClick(screen.getByRole("button", { name: "skills" }))
    expect(locationInput()).toHaveValue(SKILLS)
    await user.click(screen.getByRole("button", { name: "Up" }))
    expect(session()?.path).toBe(HOME_PATH)
    expect(locationInput()).toHaveValue(HOME_PATH)
  })

  it("focuses the location bar with Ctrl or Cmd + L and restores persisted sessions", async () => {
    useFinderStore.setState({
      sessions: {
        [windowId]: {
          path: DOCS,
          history: [HOME_PATH, DOCS],
          historyIndex: 1,
          selection: null,
          viewMode: "grid",
        },
      },
    })
    await renderFinder()

    const input = locationInput()
    expect(input).toHaveValue(DOCS)
    expect(session()?.path).toBe(DOCS)

    const home = within(placesNav()).getByRole("button", { name: "Home" })
    home.focus()
    fireEvent.keyDown(home, { key: "l", ctrlKey: true })
    expect(input).toHaveFocus()
    expect(input).toHaveProperty("selectionStart", 0)
    expect(input).toHaveProperty("selectionEnd", DOCS.length)

    home.focus()
    fireEvent.keyDown(home, { key: "a", ctrlKey: true })
    expect(home).toHaveFocus()
    fireEvent.keyDown(home, { key: "L", metaKey: true })
    expect(input).toHaveFocus()
  })
})
