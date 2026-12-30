// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"

import { ViewerApp } from "@/features/viewer/components/viewer-app"
import { ViewerFilePreview } from "@/features/viewer/components/viewer-renderers"
import type { FsFile } from "@/lib/filesystem/types"
import { useViewerStore } from "@/store/viewer"
import { useWindowStore } from "@/store/windows"

const PDF_PATH = "/home/rizkyfauziilmi/Documents/cv.pdf"
const README_PATH = "/home/rizkyfauziilmi/README.md"

function pdfFile(overrides: Partial<FsFile> = {}): FsFile {
  return {
    kind: "file",
    name: "cv.pdf",
    path: PDF_PATH,
    format: "pdf",
    mime: "application/pdf",
    size: 91925,
    categoryId: null,
    content: {
      source: "asset",
      publicPath: "files/cv.pdf",
      url: "/files/cv.pdf",
    },
    ...overrides,
  }
}

describe("ViewerApp", () => {
  it("renders the manifest PDF in a same-origin iframe", () => {
    useWindowStore.getState().openFileWindow(PDF_PATH)
    const windowId = Object.keys(useWindowStore.getState().windows)[0]

    render(<ViewerApp windowId={windowId} />)

    expect(
      screen.getByRole("region", { name: "Viewer for cv.pdf" })
    ).toBeInTheDocument()
    expect(screen.getByText(PDF_PATH)).toBeInTheDocument()
    const frame = screen.getByTitle("cv.pdf")
    expect(frame.tagName).toBe("IFRAME")
    expect(frame).toHaveAttribute("src", "/files/cv.pdf")
  })

  it("shows the fallback preview for unsupported file types", () => {
    useWindowStore.getState().openFileWindow(README_PATH)
    const windowId = Object.keys(useWindowStore.getState().windows)[0]

    const { container } = render(<ViewerApp windowId={windowId} />)

    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()
    expect(
      screen.getByText(/README\.md is stored read-only/)
    ).toBeInTheDocument()
    expect(container.querySelector("iframe")).toBeNull()
  })

  it("shows a clean error state when the file is missing or no path is selected", () => {
    useViewerStore.setState({
      sessions: { "window-1": { path: "/home/rizkyfauziilmi/missing.pdf" } },
    })
    const missing = render(<ViewerApp windowId="window-1" />)
    expect(screen.getByText("File unavailable")).toBeInTheDocument()
    missing.unmount()

    useViewerStore.setState({ sessions: { "window-2": { path: null } } })
    render(<ViewerApp windowId="window-2" />)
    expect(screen.getByText("File unavailable")).toBeInTheDocument()
  })
})

describe("ViewerFilePreview", () => {
  it("renders PDF assets and rejects non-manifest or external URLs", () => {
    const { container, rerender } = render(
      <ViewerFilePreview file={pdfFile()} />
    )
    expect(container.querySelector("iframe")).toHaveAttribute(
      "src",
      "/files/cv.pdf"
    )

    rerender(
      <ViewerFilePreview
        file={pdfFile({
          content: {
            source: "asset",
            publicPath: "files/cv.pdf",
            url: "https://evil.example/cv.pdf",
          },
        })}
      />
    )
    expect(container.querySelector("iframe")).toBeNull()
    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()

    rerender(
      <ViewerFilePreview
        file={pdfFile({
          content: {
            source: "asset",
            publicPath: "files/cv.pdf",
            url: "//evil.example/cv.pdf",
          },
        })}
      />
    )
    expect(container.querySelector("iframe")).toBeNull()

    rerender(
      <ViewerFilePreview
        file={pdfFile({ content: { source: "inline", text: "%PDF" } })}
      />
    )
    expect(container.querySelector("iframe")).toBeNull()
    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()
  })

  it("falls back for file formats without a registered renderer", () => {
    const textFile: FsFile = {
      kind: "file",
      name: "notes.txt",
      path: "/home/rizkyfauziilmi/notes.txt",
      format: "text",
      mime: "text/plain",
      size: 5,
      categoryId: null,
      content: { source: "inline", text: "hello" },
    }
    const { container } = render(<ViewerFilePreview file={textFile} />)

    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()
    expect(screen.getByText("TEXT")).toBeInTheDocument()
    expect(container.querySelector("iframe")).toBeNull()
  })
})
