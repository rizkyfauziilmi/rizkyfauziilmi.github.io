// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"

import { useMusicCompactLayout } from "@/features/music/hooks/use-music-compact-layout"

function UnattachedLayout() {
  const { compact } = useMusicCompactLayout()
  return <span>{compact ? "compact" : "wide"}</span>
}

describe("useMusicCompactLayout", () => {
  it("skips observation when the container ref is not attached", () => {
    const observe = vi.fn()
    class ObserverStub {
      observe = observe
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
    vi.stubGlobal("ResizeObserver", ObserverStub)
    try {
      render(<UnattachedLayout />)
      expect(screen.getByText("wide")).toBeInTheDocument()
      expect(observe).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
