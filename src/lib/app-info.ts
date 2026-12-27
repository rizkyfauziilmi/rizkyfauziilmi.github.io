import licenseText from "../../LICENSE?raw"
import packageJsonRaw from "../../package.json?raw"

type PackageMetadata = {
  version: string
}

const packageMetadata = JSON.parse(packageJsonRaw) as PackageMetadata

/** Product name shown in the desktop and About page. */
export const APP_NAME = "Kyra OS"

/** Application version read from `package.json`. */
export const APP_VERSION = packageMetadata.version

/** Short product description shown in About. */
export const APP_DESCRIPTION =
  "A personal portfolio presented as a desktop operating system."

/** Copyright line for the project license. */
export const APP_COPYRIGHT = "Copyright (c) 2026 Rizky Fauzi Ilmi"

/** SPDX identifier of the project license. */
export const APP_LICENSE = "MIT"

/** Full-project license text loaded from the repository `LICENSE` file. */
export const APP_LICENSE_TEXT = licenseText.trim()
