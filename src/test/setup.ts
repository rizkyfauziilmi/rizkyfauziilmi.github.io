import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"

// Load __mocks__/zustand.ts so every store resets after each test.
vi.mock("zustand")

// jsdom has no matchMedia; components such as SidebarProvider need it.
if (typeof window !== "undefined") {
  if (typeof window.matchMedia !== "function") {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string): MediaQueryList => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    })
  }

  if (typeof Element.prototype.scrollIntoView !== "function") {
    Element.prototype.scrollIntoView = () => undefined
  }

  // jsdom logs "Not implemented" for these browser APIs. Motion only restores
  // document scroll while measuring layout, and xterm tolerates a null 2D
  // canvas context when canvas rendering is unavailable.
  window.scrollTo = () => undefined
  Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value: () => null,
  })
}

if (typeof globalThis.ResizeObserver === "undefined") {
  class ResizeObserverStub implements ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub
}

afterEach(() => {
  cleanup()
})
