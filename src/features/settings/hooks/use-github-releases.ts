import * as React from "react"

import { fetchGithubReleases, type GithubRelease } from "@/lib/github/releases"
import { FetchError } from "@/lib/http/fetch"

const RELEASE_RATE_LIMIT_MESSAGE = "GitHub rate limit reached. Try again later."
const RELEASE_LOAD_ERROR_MESSAGE = "Could not load release notes from GitHub."

/** UI state for the release-notes section on the About page. */
export type GithubReleasesState =
  | { status: "loading" }
  | { status: "ready"; releases: GithubRelease[] }
  | { status: "empty" }
  | { status: "error"; message: string }

function releaseErrorMessage(error: unknown): string {
  if (
    error instanceof FetchError &&
    error.kind === "http" &&
    error.status === 403
  ) {
    return RELEASE_RATE_LIMIT_MESSAGE
  }
  return RELEASE_LOAD_ERROR_MESSAGE
}

/**
 * Loads published GitHub releases with abort-on-unmount protection and a
 * manual refresh action that bypasses the in-memory cache.
 */
export function useGithubReleases() {
  const [state, setState] = React.useState<GithubReleasesState>({
    status: "loading",
  })
  const [requestId, setRequestId] = React.useState(0)

  React.useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchGithubReleases({
      signal: controller.signal,
      force: requestId > 0,
    })
      .then((releases) => {
        if (!active) return
        setState(
          releases.length === 0
            ? { status: "empty" }
            : { status: "ready", releases }
        )
      })
      .catch((error: unknown) => {
        if (!active) return
        setState({ status: "error", message: releaseErrorMessage(error) })
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [requestId])

  const refresh = React.useCallback(() => {
    setState({ status: "loading" })
    setRequestId((id) => id + 1)
  }, [])

  return { state, refresh }
}
