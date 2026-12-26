// @vitest-environment jsdom
import { act, render, screen, within } from "@testing-library/react"

import { LibraryOffline } from "@/features/library/components/library-offline"
import { READING_BOOKS } from "@/lib/library/books"
import { getLibraryStats } from "@/lib/library/library"
import { useSettingsStore } from "@/store/settings"

const stats = getLibraryStats(READING_BOOKS)

describe("LibraryOffline", () => {
  it("shows closed-stack illustration, local shelf stats, and live connection status", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    render(<LibraryOffline />)

    expect(
      screen.getByText("The stacks are closed for now")
    ).toBeInTheDocument()
    expect(
      screen.getByText(/needs Wi-Fi to fetch covers, synopsis, and reviews/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(`Local shelf · ${stats.total} books`)
    ).toBeInTheDocument()
    expect(screen.getByText("Wi-Fi is off")).toBeInTheDocument()
    expect(screen.queryByText("Feeling bored?")).not.toBeInTheDocument()

    const finished = screen.getByText("Finished").parentElement
    const reading = screen.getByText("Reading").parentElement
    const onShelf = screen.getByText("On shelf").parentElement
    expect(
      within(finished!).getByText(String(stats.finished))
    ).toBeInTheDocument()
    expect(
      within(reading!).getByText(String(stats.reading))
    ).toBeInTheDocument()
    expect(within(onShelf!).getByText(String(stats.total))).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: null })
    })
    expect(screen.getByText("Not connected")).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.getByText("Connected to KyraNet")).toBeInTheDocument()
  })
})
