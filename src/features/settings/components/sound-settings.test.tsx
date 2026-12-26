// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import { SoundSettings } from "@/features/settings/components/sound-settings"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

function getSliderInput(groupName: string) {
  const group = screen.getByRole("group", { name: groupName })
  const input = group.querySelector('input[type="range"]')
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Missing range input for ${groupName}`)
  }
  return input
}

describe("SoundSettings", () => {
  it("shows only system volume while Music is inactive", () => {
    render(<SoundSettings />)

    expect(screen.getByText("System volume")).toBeInTheDocument()
    expect(screen.queryByText("Music player volume")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("group", { name: "Music player volume" })
    ).not.toBeInTheDocument()
  })

  it("updates system volume from the slider", () => {
    render(<SoundSettings />)

    fireEvent.change(getSliderInput("System volume"), {
      target: { value: "72" },
    })

    expect(useSettingsStore.getState().volume).toBe(72)
    expect(screen.getByText("72%")).toBeInTheDocument()
  })

  it("reveals Music player volume while Music is active and updates it", () => {
    useMusicStore.setState({ active: true, playerVolume: 55 })
    render(<SoundSettings />)

    expect(screen.getByText("System volume")).toBeInTheDocument()
    expect(screen.getByText("Music player volume")).toBeInTheDocument()
    expect(screen.getByText("55%")).toBeInTheDocument()

    fireEvent.change(getSliderInput("Music player volume"), {
      target: { value: "30" },
    })

    expect(useMusicStore.getState().playerVolume).toBe(30)
    expect(screen.getByText("30%")).toBeInTheDocument()
    expect(useSettingsStore.getState().volume).toBe(66)
  })
})
