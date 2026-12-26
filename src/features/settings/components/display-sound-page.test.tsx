// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { DisplaySoundPage } from "@/features/settings/components/display-sound-page"
import { useSettingsStore } from "@/store/settings"

function getSliderInput(groupName: string) {
  const group = screen.getByRole("group", { name: groupName })
  const input = group.querySelector('input[type="range"]')
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Missing range input for ${groupName}`)
  }
  return input
}

describe("DisplaySoundPage", () => {
  it("renders display and sound sections and updates brightness", async () => {
    render(<DisplaySoundPage />)
    await act(async () => {})

    expect(
      screen.getByRole("heading", { name: "Display & Sound" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Brightness" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Night Light" })
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Sound" })).toBeInTheDocument()

    expect(useSettingsStore.getState().brightness).toBe(100)
    expect(screen.getByText("100%")).toBeInTheDocument()

    fireEvent.change(getSliderInput("Brightness"), {
      target: { value: "55" },
    })

    expect(useSettingsStore.getState().brightness).toBe(55)
    expect(screen.getByText("55%")).toBeInTheDocument()
  })
})
