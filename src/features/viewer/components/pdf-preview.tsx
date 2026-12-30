import * as React from "react"
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { fetchArrayBuffer } from "@/lib/http/fetch"

type PdfDocumentPreviewProps = {
  url: string
}

type PdfPageProps = {
  pdf: PDFDocumentProxy
  pageNumber: number
}

function PdfPage({ pdf, pageNumber }: PdfPageProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    let task: RenderTask | null = null

    async function render() {
      try {
        const page = await pdf.getPage(pageNumber)
        if (cancelled) return
        const canvas = canvasRef.current
        if (!canvas) return
        const viewport = page.getViewport({ scale: 1.5 })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        task = page.render({ canvas, viewport })
        await task.promise
      } catch (error) {
        if (
          cancelled ||
          (error instanceof Error &&
            error.name === "RenderingCancelledException")
        ) {
          return
        }
        setFailed(true)
      }
    }

    void render()
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [pdf, pageNumber])

  if (failed) {
    return (
      <p className="px-6 py-4 text-center text-sm text-muted-foreground">
        Page {pageNumber} could not be rendered.
      </p>
    )
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Page ${pageNumber}`}
      className="block h-auto w-full rounded-sm bg-white shadow-sm"
    />
  )
}

/** Read-only PDF.js canvas renderer for a validated same-origin asset URL. */
export function PdfDocumentPreview({ url }: PdfDocumentPreviewProps) {
  const [pdf, setPdf] = React.useState<PDFDocumentProxy | null>(null)
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    let loadingTask: PDFDocumentLoadingTask | null = null
    const controller = new AbortController()

    async function load() {
      try {
        const buffer = await fetchArrayBuffer(
          new URL(url, window.location.href).href,
          { signal: controller.signal }
        )
        if (cancelled) return
        const pdfjs = await import("pdfjs-dist")
        if (cancelled) return
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
        loadingTask = pdfjs.getDocument({
          data: new Uint8Array(buffer),
        })
        const document = await loadingTask.promise
        if (cancelled) return
        setPdf(document)
      } catch {
        if (!cancelled) setFailed(true)
      }
    }

    void load()
    return () => {
      cancelled = true
      controller.abort()
      void loadingTask?.destroy()
    }
  }, [url])

  if (failed) {
    return (
      <Empty className="h-full rounded-none border-0">
        <EmptyMedia variant="icon">
          <span aria-hidden="true" className="font-mono text-[10px]">
            PDF
          </span>
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Could not load PDF</EmptyTitle>
          <EmptyDescription>
            The PDF could not be read from local storage.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (!pdf) {
    return (
      <div
        role="status"
        className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground"
      >
        <Spinner aria-hidden="true" />
        Loading PDF…
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-muted/40 p-4">
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        {Array.from({ length: pdf.numPages }, (_, index) => (
          <PdfPage key={index} pdf={pdf} pageNumber={index + 1} />
        ))}
      </div>
    </div>
  )
}
