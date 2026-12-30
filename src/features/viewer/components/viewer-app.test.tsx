// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"

import { ViewerApp } from "@/features/viewer/components/viewer-app"
import { ViewerFilePreview } from "@/features/viewer/components/viewer-renderers"
import type { FsFile } from "@/lib/filesystem/types"
import { useViewerStore } from "@/store/viewer"
import { useWindowStore } from "@/store/windows"

const pdfjsMock = vi.hoisted(() => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: vi.fn(),
}))

vi.mock("pdfjs-dist", () => pdfjsMock)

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

function createPdfDocument(numPages = 1) {
  const renderTask = { promise: Promise.resolve(), cancel: vi.fn() }
  return {
    numPages,
    getPage: vi.fn(async () => ({
      getViewport: () => ({ width: 600, height: 840 }),
      render: vi.fn(() => renderTask),
    })),
    destroy: vi.fn(),
    renderTask,
  }
}

function stubPdfFetch() {
  const fetchMock = vi.fn(
    async () => new Response(new Uint8Array([37, 80, 68, 70]))
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function createLoadingTask(
  document: {
    numPages: number
    getPage: ReturnType<typeof vi.fn>
    destroy: ReturnType<typeof vi.fn>
  } = createPdfDocument()
) {
  return {
    promise: Promise.resolve(document),
    destroy: vi.fn(async () => {}),
    document,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  pdfjsMock.getDocument.mockReset()
  pdfjsMock.GlobalWorkerOptions.workerSrc = ""
})

describe("ViewerApp", () => {
  it("renders a manifest PDF with pdf.js and destroys it on unmount", async () => {
    const fetchMock = stubPdfFetch()
    const loadingTask = createLoadingTask()
    pdfjsMock.getDocument.mockReturnValue(loadingTask)
    useWindowStore.getState().openFileWindow(PDF_PATH)
    const windowId = Object.keys(useWindowStore.getState().windows)[0]

    const view = render(<ViewerApp windowId={windowId} />)

    expect(
      screen.getByRole("region", { name: "Viewer for cv.pdf" })
    ).toBeInTheDocument()
    expect(screen.getByText(PDF_PATH)).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("Loading PDF")
    expect(document.querySelector("iframe")).toBeNull()

    await waitFor(() =>
      expect(screen.getByLabelText("Page 1")).toBeInTheDocument()
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(pdfjsMock.GlobalWorkerOptions.workerSrc).toContain("pdf.worker")
    expect(pdfjsMock.getDocument).toHaveBeenCalledWith({
      data: new Uint8Array([37, 80, 68, 70]),
    })

    view.unmount()
    expect(loadingTask.destroy).toHaveBeenCalledTimes(1)
  })

  it("renders markdown with the shared MarkdownPreview", () => {
    stubPdfFetch()
    useWindowStore.getState().openFileWindow(README_PATH)
    const windowId = Object.keys(useWindowStore.getState().windows)[0]

    const { container } = render(<ViewerApp windowId={windowId} />)

    expect(
      screen.getByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).toBeInTheDocument()
    expect(container.querySelector("iframe")).toBeNull()
    expect(screen.queryByText("Preview not available yet")).toBeNull()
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
  it("renders PDF assets and rejects non-manifest or external URLs", async () => {
    const loadingTask = createLoadingTask()
    pdfjsMock.getDocument.mockReturnValue(loadingTask)
    const fetchMock = stubPdfFetch()
    const { container, rerender } = render(
      <ViewerFilePreview file={pdfFile()} />
    )
    expect(screen.getByRole("status")).toHaveTextContent("Loading PDF")
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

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
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("renders code files with the shared highlighted code block", () => {
    const codeFile: FsFile = {
      kind: "file",
      name: "profile.ts",
      path: "/home/rizkyfauziilmi/profile.ts",
      format: "typescript",
      mime: "text/typescript",
      size: 24,
      categoryId: null,
      content: { source: "inline", text: "export const answer = 42\n" },
    }
    const { container } = render(<ViewerFilePreview file={codeFile} />)

    expect(container.querySelector('[data-slot="code-block"]')).not.toBeNull()
    expect(container.textContent).toContain("export const answer = 42")
    expect(container.querySelector("iframe")).toBeNull()
  })

  it("renders plain text files in the code block and binary files as fallback", () => {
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
    const { container, rerender } = render(
      <ViewerFilePreview file={textFile} />
    )
    expect(container.querySelector('[data-slot="code-block"]')).not.toBeNull()
    expect(container.textContent).toContain("hello")

    rerender(
      <ViewerFilePreview
        file={{
          ...textFile,
          name: "photo.png",
          path: "/home/rizkyfauziilmi/photo.png",
          format: "binary",
          mime: "image/png",
          content: {
            source: "asset",
            publicPath: "files/photo.png",
            url: "/files/photo.png",
          },
        }}
      />
    )
    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()
  })

  it("shows a page error when a PDF page fails to render", async () => {
    stubPdfFetch()
    const document = {
      numPages: 1,
      getPage: vi.fn(async () => ({
        getViewport: () => ({ width: 600, height: 840 }),
        render: () => ({
          promise: Promise.resolve().then(() => {
            throw new Error("render failed")
          }),
          cancel: vi.fn(),
        }),
      })),
      destroy: vi.fn(),
    }
    pdfjsMock.getDocument.mockReturnValue(createLoadingTask(document))

    render(<ViewerFilePreview file={pdfFile()} />)

    expect(
      await screen.findByText("Page 1 could not be rendered.")
    ).toBeInTheDocument()
  })

  it("falls back for asset-backed markdown and code files", () => {
    const asset = {
      source: "asset" as const,
      publicPath: "files/notes.md",
      url: "/files/notes.md",
    }
    const markdown: FsFile = {
      kind: "file",
      name: "notes.md",
      path: "/home/rizkyfauziilmi/notes.md",
      format: "markdown",
      mime: "text/markdown",
      size: 5,
      categoryId: null,
      content: asset,
    }
    const { rerender } = render(<ViewerFilePreview file={markdown} />)
    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()

    rerender(
      <ViewerFilePreview
        file={{ ...markdown, name: "notes.ts", format: "typescript" }}
      />
    )
    expect(screen.getByText("Preview not available yet")).toBeInTheDocument()
  })

  it("shows a clean error when pdf.js cannot load the document", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not a pdf"))
    )
    pdfjsMock.getDocument.mockReturnValue({
      promise: Promise.resolve().then(() => {
        throw new Error("invalid pdf")
      }),
      destroy: vi.fn(async () => {}),
    })

    render(<ViewerFilePreview file={pdfFile()} />)

    expect(await screen.findByText("Could not load PDF")).toBeInTheDocument()
  })
})
