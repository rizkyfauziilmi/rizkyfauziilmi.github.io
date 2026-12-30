import { STATIC_ASSET_FILES } from "@/lib/filesystem/assets"
import { HOME_PATH } from "@/lib/filesystem/path"

const PUBLIC_FILES = import.meta.glob("/public/**/*")

describe("static asset manifest", () => {
  it("only registers canonical document paths under public/files", () => {
    for (const asset of STATIC_ASSET_FILES) {
      expect(asset.path.startsWith(`${HOME_PATH}/Documents/`)).toBe(true)
      expect(asset.publicPath.startsWith("files/")).toBe(true)
      expect(asset.mime.trim()).not.toBe("")
      expect(Number.isFinite(asset.size) && asset.size >= 0).toBe(true)
    }
  })

  it("points at real files under public/", () => {
    for (const asset of STATIC_ASSET_FILES) {
      expect(`/public/${asset.publicPath}` in PUBLIC_FILES).toBe(true)
    }
  })
})
