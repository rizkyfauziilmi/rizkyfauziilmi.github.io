import licenseText from "../../LICENSE?raw"
import packageJsonRaw from "../../package.json?raw"
import {
  APP_COPYRIGHT,
  APP_DESCRIPTION,
  APP_LICENSE,
  APP_LICENSE_TEXT,
  APP_NAME,
  APP_VERSION,
} from "@/lib/app-info"

type PackageMetadata = {
  version: string
}

describe("app info", () => {
  it("reads the app version from package.json", () => {
    const packageMetadata = JSON.parse(packageJsonRaw) as PackageMetadata

    expect(APP_VERSION).toBe(packageMetadata.version)
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it("exposes Kyra OS identity and the MIT project license", () => {
    expect(APP_NAME).toBe("Kyra OS")
    expect(APP_DESCRIPTION).toBe(
      "A personal portfolio presented as a desktop operating system."
    )
    expect(APP_LICENSE).toBe("MIT")
    expect(APP_COPYRIGHT).toBe("Copyright (c) 2026 Rizky Fauzi Ilmi")
    expect(APP_LICENSE_TEXT).toBe(licenseText.trim())
    expect(APP_LICENSE_TEXT).toContain("MIT License")
    expect(APP_LICENSE_TEXT).toContain(APP_COPYRIGHT)
  })
})
