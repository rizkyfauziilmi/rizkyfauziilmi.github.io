// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { CodeTabStrip } from "@/features/code/components/code-tab-strip"

describe("CodeTabStrip", () => {
  it("renders open tabs, selects files, closes tabs, and skips stale paths", async () => {
    const onSelectFile = vi.fn()
    const onCloseFile = vi.fn()

    render(
      <CodeTabStrip
        activeFileId="README.md"
        openFiles={["missing.ts", "README.md", "profile.ts"]}
        onSelectFile={onSelectFile}
        onCloseFile={onCloseFile}
      />
    )
    await act(async () => {})

    expect(
      screen.getByRole("tablist", { name: "Open files" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("tab", { name: "missing.ts" })
    ).not.toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "README.md" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
    expect(screen.getByRole("tab", { name: "profile.ts" })).toHaveAttribute(
      "aria-selected",
      "false"
    )

    fireEvent.click(screen.getByRole("tab", { name: "profile.ts" }))
    expect(onSelectFile).toHaveBeenCalledWith("profile.ts")

    fireEvent.click(screen.getByRole("button", { name: "Close README.md" }))
    expect(onCloseFile).toHaveBeenCalledWith("README.md")
  })
})
