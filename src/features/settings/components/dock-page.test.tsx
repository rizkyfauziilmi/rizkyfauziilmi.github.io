// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { DockPage } from "@/features/settings/components/dock-page"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { DEFAULT_DOCK_PREFERENCES } from "@/lib/window/dock-preferences"
import { useDockStore } from "@/store/dock"

describe("DockPage", () => {
  it("updates dock preferences and resets only preferences to defaults", async () => {
    const user = userEvent.setup()
    render(<DockPage />)
    await act(async () => {})

    expect(screen.getByRole("heading", { name: "Dock" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Auto-hide" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Magnification" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Icon size" })
    ).toBeInTheDocument()

    const autoHide = screen.getByRole("switch", { name: "Auto-hide" })
    const magnification = screen.getByRole("switch", {
      name: "Magnification",
    })
    const small = screen.getByRole("button", { name: "Small" })
    const medium = screen.getByRole("button", { name: "Medium" })
    const large = screen.getByRole("button", { name: "Large" })
    const reset = screen.getByRole("button", {
      name: "Reset dock preferences",
    })

    expect(autoHide).toHaveAttribute("aria-checked", "true")
    expect(magnification).toHaveAttribute("aria-checked", "true")
    expect(small).toHaveAttribute("aria-pressed", "false")
    expect(medium).toHaveAttribute("aria-pressed", "true")
    expect(large).toHaveAttribute("aria-pressed", "false")
    expect(reset).toBeDisabled()

    useDockStore.getState().moveApp("finder", 2)
    const order = useDockStore.getState().order

    await user.click(large)
    expect(useDockStore.getState().iconSize).toBe("large")
    expect(large).toHaveAttribute("aria-pressed", "true")
    expect(medium).toHaveAttribute("aria-pressed", "false")
    expect(reset).toBeEnabled()

    await user.click(reset)
    expect(useDockStore.getState()).toMatchObject(DEFAULT_DOCK_PREFERENCES)
    expect(reset).toBeDisabled()

    await user.click(magnification)
    expect(useDockStore.getState().magnification).toBe(false)
    expect(magnification).toHaveAttribute("aria-checked", "false")
    expect(reset).toBeEnabled()
    await user.click(magnification)
    expect(useDockStore.getState().magnification).toBe(true)

    await user.click(small)
    expect(useDockStore.getState().iconSize).toBe("small")
    await user.click(medium)
    expect(useDockStore.getState().iconSize).toBe("medium")

    await user.click(autoHide)
    expect(useDockStore.getState().autoHide).toBe(false)
    expect(autoHide).toHaveAttribute("aria-checked", "false")
    expect(reset).toBeEnabled()
    await user.click(autoHide)
    expect(useDockStore.getState().autoHide).toBe(true)

    await user.click(autoHide)
    await user.click(magnification)
    await user.click(small)
    expect(useDockStore.getState()).toMatchObject({
      autoHide: false,
      magnification: false,
      iconSize: "small",
    })
    await user.click(reset)
    expect(useDockStore.getState()).toMatchObject(DEFAULT_DOCK_PREFERENCES)
    expect(useDockStore.getState().order).toEqual(order)
    expect(useDockStore.getState().order).not.toEqual(DEFAULT_DOCK_ORDER)
  })
})
