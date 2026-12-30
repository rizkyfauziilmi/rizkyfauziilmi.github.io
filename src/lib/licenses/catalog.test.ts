import packageJsonRaw from "../../../package.json?raw"
import { APP_COPYRIGHT, APP_LICENSE, APP_LICENSE_TEXT } from "@/lib/app-info"
import {
  DEVELOPMENT_DEPENDENCIES,
  PROJECT_LICENSE,
  RESOURCES,
  RUNTIME_DEPENDENCIES,
  type CreditEntry,
} from "@/lib/licenses/catalog"
import { TRACKS } from "@/lib/music/tracks"

type PackageMetadata = {
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
}

const packageMetadata = JSON.parse(packageJsonRaw) as PackageMetadata

function expectCompleteCredits(entries: readonly CreditEntry[]) {
  expect(new Set(entries.map((entry) => entry.name)).size).toBe(entries.length)
  for (const entry of entries) {
    expect(entry.purpose.trim()).not.toBe("")
    expect(entry.license.trim()).not.toBe("")
  }
}

describe("license catalog", () => {
  it("describes the MIT project license from app metadata", () => {
    expect(PROJECT_LICENSE).toEqual({
      name: APP_LICENSE,
      spdx: "MIT",
      summary: "Kyra OS is free and open source under the MIT License.",
      copyright: APP_COPYRIGHT,
      text: APP_LICENSE_TEXT,
    })
  })

  it("lists every direct runtime dependency with its license", () => {
    expect(RUNTIME_DEPENDENCIES.map((entry) => entry.name).sort()).toEqual(
      Object.keys(packageMetadata.dependencies).sort()
    )
    expectCompleteCredits(RUNTIME_DEPENDENCIES)

    const licenses = Object.fromEntries(
      RUNTIME_DEPENDENCIES.map((entry) => [entry.name, entry.license])
    )
    expect(licenses["react"]).toBe("MIT")
    expect(licenses["class-variance-authority"]).toBe("Apache-2.0")
    expect(licenses["lucide-react"]).toBe("ISC")
    expect(licenses["pdfjs-dist"]).toBe("Apache-2.0")
    expect(licenses["@fontsource-variable/geist"]).toBe("OFL-1.1")
    expect(licenses["@fontsource-variable/geist-mono"]).toBe("OFL-1.1")
  })

  it("lists every direct development dependency with its license", () => {
    expect(DEVELOPMENT_DEPENDENCIES.map((entry) => entry.name).sort()).toEqual(
      Object.keys(packageMetadata.devDependencies).sort()
    )
    expectCompleteCredits(DEVELOPMENT_DEPENDENCIES)

    const licenses = Object.fromEntries(
      DEVELOPMENT_DEPENDENCIES.map((entry) => [entry.name, entry.license])
    )
    expect(licenses["typescript"]).toBe("Apache-2.0")
    expect(licenses["vite"]).toBe("MIT")
  })

  it("credits built-in assets and every bundled music track", () => {
    expectCompleteCredits(RESOURCES)
    expect(RESOURCES).toHaveLength(TRACKS.length + 4)
    expect(RESOURCES).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "orb-light.webp",
          license: "MIT",
        }),
        expect.objectContaining({
          name: "orb-dark.png",
          license: "MIT",
        }),
        expect.objectContaining({
          name: "kse-logo.png",
          license: "MIT",
        }),
        expect.objectContaining({
          name: "vite.svg",
          license: "CC0-1.0",
        }),
      ])
    )

    for (const track of TRACKS) {
      expect(RESOURCES).toContainEqual({
        name: track.title,
        purpose: `Lofi music track by ${track.artist} (${track.mood})`,
        license: "CC0-1.0",
      })
    }
  })
})
