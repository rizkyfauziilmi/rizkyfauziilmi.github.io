import {
  APPS,
  DOCK_APPS,
  getAppDefinition,
  type AppId,
} from "@/lib/window/apps"

describe("app catalog", () => {
  it("declares which apps require Wi-Fi", () => {
    expect(APPS.filter((app) => app.needWifi).map((app) => app.id)).toEqual([
      "browser",
      "library",
      "music",
    ])
    expect(APPS.filter((app) => !app.needWifi).map((app) => app.id)).toEqual([
      "finder",
      "code",
      "terminal",
      "mail",
      "settings",
    ])
  })

  it("looks up app definitions and dock entries", () => {
    expect(getAppDefinition("library")).toMatchObject({
      label: "Library",
      needWifi: true,
    })
    expect(getAppDefinition("mail")).toMatchObject({
      label: "Mail",
      needWifi: false,
    })
    expect(getAppDefinition("missing" as AppId)).toBeUndefined()
    expect(DOCK_APPS.map((app) => app.id)).not.toContain("settings")
  })
})
