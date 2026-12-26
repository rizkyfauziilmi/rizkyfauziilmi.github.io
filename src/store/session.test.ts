import { USER } from "@/lib/session/profile"
import { useAuthStore } from "@/store/auth"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"
const PASSWORD_PROOF = { method: "password", password: "rizky0806" } as const

async function unlock() {
  await useSessionStore.getState().unlock(PASSWORD_PROOF)
}

async function unlockWithSignal(signal: AbortSignal) {
  await useSessionStore.getState().unlock(PASSWORD_PROOF, signal)
}

describe("useSessionStore", () => {
  beforeEach(() => {
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
  })

  it("keeps device settings across lock, logout, and shutdown", async () => {
    useSettingsStore.setState({
      wifi: false,
      airplane: true,
      volume: 20,
      brightness: 30,
    })

    useSessionStore.getState().lock()
    await unlock()
    useSessionStore.getState().logout()
    await unlock()
    useSessionStore.getState().shutdown()

    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      airplane: true,
      volume: 20,
      brightness: 30,
    })
  })

  it("verifies the supplied proof inside unlock before entering the desktop", async () => {
    await expect(
      useSessionStore
        .getState()
        .unlock({ method: "password", password: "wrong" })
    ).rejects.toThrow("Incorrect password")
    expect(useSessionStore.getState().screen).toBe("lock")

    await unlock()
    expect(useSessionStore.getState().screen).toBe("desktop")
  })

  it("skips unlocking when the attempt is aborted before verification settles", async () => {
    const controller = new AbortController()
    controller.abort()
    await unlockWithSignal(controller.signal)
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("skips unlocking when aborted while verification is pending", async () => {
    const controller = new AbortController()
    let resolve!: () => void
    const pending = new Promise<void>((next) => {
      resolve = next
    })
    const spy = vi
      .spyOn(useAuthStore.getState(), "verifyProof")
      .mockReturnValue(pending)

    const attempt = unlockWithSignal(controller.signal)
    controller.abort()
    resolve()
    await attempt

    expect(useSessionStore.getState().screen).toBe("lock")
    spy.mockRestore()
  })

  it("rejects password unlock when no password is configured", async () => {
    useAuthStore.setState({ passwordHash: null, onboarded: false })
    await expect(unlock()).rejects.toThrow("Password is not set.")
    expect(useSessionStore.getState().screen).toBe("lock")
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

  it("moves between desktop, lock, logout, and shutdown", async () => {
    useSessionStore.getState().lock()
    expect(useSessionStore.getState().screen).toBe("lock")

    await unlock()
    expect(useSessionStore.getState().screen).toBe("desktop")

    useSessionStore.getState().logout()
    expect(useSessionStore.getState().screen).toBe("logout")

    await unlock()
    useSessionStore.getState().shutdown()
    expect(useSessionStore.getState().screen).toBe("shutdown")
  })

  it("resets windows on logout and shutdown but not when choosing a user from lock", async () => {
    useWindowStore.getState().openWindow("finder")
    useSessionStore.getState().chooseUser()
    expect(useSessionStore.getState().screen).toBe("logout")
    expect(Object.keys(useWindowStore.getState().windows)).toHaveLength(1)

    useSessionStore.getState().logout()
    expect(useWindowStore.getState().windows).toEqual({})
    expect(useWindowStore.getState().focusedId).toBeNull()
    expect(useWindowStore.getState().topZ).toBe(0)

    useWindowStore.getState().openWindow("browser")
    await unlock()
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
