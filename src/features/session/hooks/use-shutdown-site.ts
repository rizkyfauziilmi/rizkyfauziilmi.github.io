import * as React from "react"

import { shutdownSite } from "@/lib/session/session"
import { useSessionStore } from "@/store/session"

/** Closes the site when the session enters the shutdown screen. */
export function useShutdownSite() {
  const screen = useSessionStore((state) => state.screen)

  React.useEffect(() => {
    if (screen === "shutdown") {
      shutdownSite()
    }
  }, [screen])
}
