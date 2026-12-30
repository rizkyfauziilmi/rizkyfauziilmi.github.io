import type { StaticAssetEntry } from "./types"

/**
 * Static files under `public/` exposed in the virtual filesystem. Drop the
 * file in `public/`, add an entry here, and tests verify it exists on disk.
 */
export const STATIC_ASSET_FILES: readonly StaticAssetEntry[] = [
  {
    path: "/home/rizkyfauziilmi/Documents/cv.pdf",
    publicPath: "files/cv.pdf",
    mime: "application/pdf",
    size: 91925,
  },
]
