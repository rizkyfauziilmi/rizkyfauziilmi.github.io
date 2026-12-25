import * as React from "react"

/**
 * Returns a ref for the active track row and smoothly scrolls it into view
 * whenever the active track changes.
 */
export function useScrollToActiveTrack(currentId: string) {
  const activeRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    activeRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    })
  }, [currentId])

  return activeRef
}
