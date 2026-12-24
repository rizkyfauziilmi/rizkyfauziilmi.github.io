import { beforeEach, describe, expect, it } from "vitest"

import { createInitialMailState } from "@/lib/mail/mail"
import { useMailStore } from "@/store/mail"

describe("useMailStore", () => {
  beforeEach(() => {
    useMailStore.setState(createInitialMailState())
  })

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
  })

  it("resets to the seed read, starred, and trash state", () => {
    const store = useMailStore.getState()
    store.markRead("linkedin-welcome")
    store.toggleStar("github-welcome")
    store.trashMessage("instagram-welcome")

    useMailStore.getState().reset()

    expect(useMailStore.getState()).toMatchObject(createInitialMailState())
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
