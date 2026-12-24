import * as React from "react"

import { fetchProjectReadme } from "@/features/browser/lib/readme"

type ReadmeResult = {
  repo: string
  markdown: string | null
}

/** Loads a project's README with abort-on-unmount and stale-result protection. */
export function useProjectReadme(repo: string | undefined) {
  const [result, setResult] = React.useState<ReadmeResult | null>(null)

  React.useEffect(() => {
    if (!repo) return
    const controller = new AbortController()
    let active = true
    fetchProjectReadme(repo, controller.signal)
      .then((markdown) => {
        if (active) {
          setResult({ repo, markdown })
        }
      })
      .catch(() => {
        if (active) {
          setResult({ repo, markdown: null })
        }
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [repo])

  if (!repo) return { status: "unavailable" as const }
  if (result?.repo !== repo) return { status: "loading" as const }
  if (!result.markdown) return { status: "unavailable" as const }
  return { status: "ready" as const, markdown: result.markdown }
}
