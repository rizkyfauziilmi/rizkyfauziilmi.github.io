import { APPS, getAppDefinition, type AppId } from "@/lib/window/apps"

describe("app catalog", () => {
  it("declares which apps require Wi-Fi", () => {
    expect(APPS.filter((app) => app.needWifi).map((app) => app.id)).toEqual([
      "browser",
      "library",
      "games",
      "music",
    ])
    expect(APPS.filter((app) => !app.needWifi).map((app) => app.id)).toEqual([
      "finder",
      "code",
      "terminal",
      "mail",
      "settings",
      "viewer",
    ])
  })

  it("declares which apps are pinned to the dock by default", () => {
    expect(APPS.filter((app) => app.pinToDock).map((app) => app.id)).toEqual([
      "finder",
      "browser",
      "code",
      "terminal",
      "mail",
    ])
    expect(APPS.filter((app) => !app.pinToDock).map((app) => app.id)).toEqual([
      "library",
      "games",
      "music",
      "settings",
      "viewer",
    ])
  })

  it("looks up app definitions", () => {
    expect(getAppDefinition("library")).toMatchObject({
      label: "Library",
      needWifi: true,
      pinToDock: false,
    })
    expect(getAppDefinition("games")).toMatchObject({
      label: "Game Library",
      instanceMode: "multiple",
      needWifi: true,
      pinToDock: false,
    })
    expect(getAppDefinition("mail")).toMatchObject({
      label: "Mail",
      needWifi: false,
      pinToDock: true,
    })
    expect(getAppDefinition("viewer")).toMatchObject({
      label: "Viewer",
      instanceMode: "multiple",
      needWifi: false,
      pinToDock: false,
    })
    expect(getAppDefinition("missing" as AppId)).toBeUndefined()
  })
})
