import * as React from "react"

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

/**
 * Shows a loading state for `delayMs` whenever `key` changes, then marks the
 * page as loaded. Cached pages pass `delayMs = 0` and render immediately.
 */
export function useSyntheticLoad(
  key: string,
  delayMs: number,
  onLoaded: () => void
): boolean {
  const [readyKey, setReadyKey] = React.useState<string | null>(() =>
    typeof window !== "undefined" && delayMs > 0 ? null : key
  )
  const onLoadedRef = React.useRef(onLoaded)

  React.useEffect(() => {
    onLoadedRef.current = onLoaded
  })

  useIsomorphicLayoutEffect(() => {
    if (delayMs <= 0) return
    const timeout = window.setTimeout(() => {
      onLoadedRef.current()
      setReadyKey(key)
    }, delayMs)
    return () => window.clearTimeout(timeout)
  }, [delayMs, key])

  return delayMs > 0 && readyKey !== key
}
