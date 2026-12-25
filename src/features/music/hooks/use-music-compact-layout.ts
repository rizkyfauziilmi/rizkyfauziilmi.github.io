import * as React from "react"

/** Container width below which Music swaps its queue sidebar for a sheet. */
export const MUSIC_COMPACT_BREAKPOINT = 640

/**
 * Observes the Music window container and reports whether it is narrower than
 * the compact breakpoint. Uses ResizeObserver rather than the viewport so a
 * floating, snapped, or resized window switches layout on its own width.
 */
export function useMusicCompactLayout() {
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const [compact, setCompact] = React.useState(false)

  React.useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const update = (width: number) => {
      const next = width > 0 && width < MUSIC_COMPACT_BREAKPOINT
      setCompact((current) => (current === next ? current : next))
    }

    update(node.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      update(entry?.contentRect.width ?? node.getBoundingClientRect().width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return { containerRef, compact }
}
