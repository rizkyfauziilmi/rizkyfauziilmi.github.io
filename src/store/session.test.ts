import { beforeEach, describe, expect, it } from "vitest"

import { USER } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

describe("useSessionStore", () => {
  beforeEach(() => {
    useSessionStore.setState({
      screen: "desktop",
      activeUserId: USER.id,
      sessionActionsOpen: false,
    })
    useWindowStore.setState({
      windows: {},
      focusedId: null,
      topZ: 0,
      interaction: null,
      snapPreview: null,
    })
  })

  it("keeps device settings across lock, logout, and shutdown", () => {
    useSettingsStore.setState({
      wifi: false,
      airplane: true,
      volume: 20,
      brightness: 30,
    })

    useSessionStore.getState().lock()
    useSessionStore.getState().unlock()
    useSessionStore.getState().logout()
    useSessionStore.getState().unlock()
    useSessionStore.getState().shutdown()

    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      airplane: true,
      volume: 20,
      brightness: 30,
    })
  })

  it("tracks the transient session actions overlay", () => {
    useSessionStore.getState().openSessionActions()
    expect(useSessionStore.getState().sessionActionsOpen).toBe(true)

    useSessionStore.getState().closeSessionActions()
    expect(useSessionStore.getState().sessionActionsOpen).toBe(false)

    useSessionStore.getState().openSessionActions()
    useSessionStore.getState().lock()
    expect(useSessionStore.getState().sessionActionsOpen).toBe(false)
  })

  it("defaults fresh sessions to the lock screen", () => {
    expect(useSessionStore.getInitialState().screen).toBe("lock")
  })

  it("moves between desktop, lock, logout, and shutdown", () => {
    useSessionStore.getState().lock()
    expect(useSessionStore.getState().screen).toBe("lock")

    useSessionStore.getState().unlock()
    expect(useSessionStore.getState().screen).toBe("desktop")

    useSessionStore.getState().logout()
    expect(useSessionStore.getState().screen).toBe("logout")

    useSessionStore.getState().unlock()
    useSessionStore.getState().shutdown()
    expect(useSessionStore.getState().screen).toBe("shutdown")
  })

  it("resets windows on logout and shutdown but not when choosing a user from lock", () => {
    useWindowStore.getState().openWindow("finder")
    useSessionStore.getState().chooseUser()
    expect(useSessionStore.getState().screen).toBe("logout")
    expect(Object.keys(useWindowStore.getState().windows)).toHaveLength(1)

    useSessionStore.getState().logout()
    expect(useWindowStore.getState().windows).toEqual({})
    expect(useWindowStore.getState().focusedId).toBeNull()
    expect(useWindowStore.getState().topZ).toBe(0)

    useWindowStore.getState().openWindow("browser")
    useSessionStore.getState().unlock()
    useSessionStore.getState().shutdown()
    expect(useWindowStore.getState().windows).toEqual({})
    expect(useSessionStore.getState().screen).toBe("shutdown")
  })

  it("selects a user and opens the lock screen for that user", () => {
    useSessionStore.getState().logout()
    useSessionStore.getState().selectUser(USER.id)

    expect(useSessionStore.getState().screen).toBe("lock")
    expect(useSessionStore.getState().activeUserId).toBe(USER.id)
  })

  it("persists shutdown as locked so reload returns to the lock screen", () => {
    useSessionStore.getState().shutdown()
    const partialize = useSessionStore.persist.getOptions().partialize

    expect(partialize?.(useSessionStore.getState())).toEqual({
      screen: "lock",
      activeUserId: USER.id,
    })
  })
})
