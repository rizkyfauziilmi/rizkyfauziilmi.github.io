import { createInitialMailState } from "@/lib/mail/mail"
import { useMailStore } from "@/store/mail"
import { useSettingsStore } from "@/store/settings"

describe("useMailStore", () => {
  it("marks messages read and unread without duplicating ids", () => {
    const store = useMailStore.getState()
    store.markRead("linkedin-welcome")
    store.markRead("linkedin-welcome")

    expect(useMailStore.getState().readIds).toContain("linkedin-welcome")
    expect(
      useMailStore.getState().readIds.filter((id) => id === "linkedin-welcome")
    ).toHaveLength(1)

    useMailStore.getState().markUnread("linkedin-welcome")
    expect(useMailStore.getState().readIds).not.toContain("linkedin-welcome")
  })

  it("toggles read state in both directions", () => {
    expect(useMailStore.getState().readIds).toContain("github-security")

    useMailStore.getState().toggleRead("github-security")
    expect(useMailStore.getState().readIds).not.toContain("github-security")

    useMailStore.getState().toggleRead("github-security")
    expect(useMailStore.getState().readIds).toContain("github-security")
  })

  it("toggles starred state", () => {
    expect(useMailStore.getState().starredIds).toEqual(["github-welcome"])

    useMailStore.getState().toggleStar("github-welcome")
    expect(useMailStore.getState().starredIds).toEqual([])

    useMailStore.getState().toggleStar("instagram-welcome")
    expect(useMailStore.getState().starredIds).toEqual(["instagram-welcome"])
  })

  it("moves messages to trash and restores them", () => {
    useMailStore.getState().trashMessage("github-welcome")
    useMailStore.getState().trashMessage("github-welcome")
    expect(useMailStore.getState().trashedIds).toEqual(["github-welcome"])

    useMailStore.getState().restoreMessage("github-welcome")
    expect(useMailStore.getState().trashedIds).toEqual([])

    useMailStore.getState().restoreMessage("github-welcome")
    expect(useMailStore.getState().trashedIds).toEqual([])
  })

  it("resets to the seed read, starred, and trash state", () => {
    const store = useMailStore.getState()
    store.markRead("linkedin-welcome")
    store.toggleStar("github-welcome")
    store.trashMessage("instagram-welcome")

    useMailStore.getState().reset()

    expect(useMailStore.getState()).toMatchObject(createInitialMailState())
  })

  it("normalizes malformed persisted mail ids on migration and merge", () => {
    const options = useMailStore.persist.getOptions()
    const migrated = options.migrate?.(
      {
        readIds: null,
        starredIds: ["github-welcome", "github-welcome", 42, "missing"],
        trashedIds: ["linkedin-welcome"],
      },
      0
    )

    expect(migrated).toEqual({
      readIds: createInitialMailState().readIds,
      starredIds: ["github-welcome"],
      trashedIds: ["linkedin-welcome"],
    })

    const merged = options.merge?.(
      {
        readIds: {},
        starredIds: "x",
        trashedIds: null,
      },
      useMailStore.getState()
    )
    expect(merged).toMatchObject(createInitialMailState())
  })

  it("persists only read, starred, and trashed ids", () => {
    useMailStore.getState().trashMessage("instagram-profile")
    const partialize = useMailStore.persist.getOptions().partialize
    const persisted = partialize?.(useMailStore.getState())

    expect(persisted).toEqual({
      readIds: createInitialMailState().readIds,
      starredIds: ["github-welcome"],
      trashedIds: ["instagram-profile"],
    })
    expect(persisted).not.toHaveProperty("markRead")
  })
})

describe("useMailStore offline guards", () => {
  it("ignores mailbox mutations without Wi-Fi and applies them after reconnect", () => {
    useMailStore.getState().trashMessage("github-welcome")
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const before = useMailStore.getState()

    before.markRead("linkedin-welcome")
    before.markUnread("github-security")
    before.toggleRead("github-security")
    before.toggleStar("github-welcome")
    before.trashMessage("instagram-welcome")
    before.restoreMessage("github-welcome")

    const afterOffline = useMailStore.getState()
    expect(afterOffline.readIds).toEqual(before.readIds)
    expect(afterOffline.starredIds).toEqual(before.starredIds)
    expect(afterOffline.trashedIds).toEqual(before.trashedIds)

    // Wi-Fi on without a connected network is still offline.
    useSettingsStore.setState({ wifi: true, wifiNetworkId: null })
    useMailStore.getState().trashMessage("instagram-welcome")
    expect(useMailStore.getState().trashedIds).toEqual(before.trashedIds)

    useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    useMailStore.getState().restoreMessage("github-welcome")
    useMailStore.getState().markRead("linkedin-welcome")
    expect(useMailStore.getState().trashedIds).toEqual([])
    expect(useMailStore.getState().readIds).toContain("linkedin-welcome")
  })
})
