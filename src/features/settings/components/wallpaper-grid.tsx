import { Moon, Sun } from "lucide-react"

import { WallpaperCard } from "@/features/settings/components/wallpaper-card"
import { UserWallpaperCard } from "@/features/settings/components/user-wallpaper-card"
import { WallpaperUploadCard } from "@/features/settings/components/wallpaper-upload-card"
import {
  BUILTIN_WALLPAPERS,
  SYSTEM_WALLPAPER_ID,
  type UserWallpaper,
} from "@/lib/wallpapers/catalog"

function SystemWallpaperPreview() {
  const [lightWallpaper, darkWallpaper] = BUILTIN_WALLPAPERS

  return (
    <div aria-hidden="true" className="relative grid size-full grid-cols-2">
      <div
        className="bg-cover bg-center"
        style={{ backgroundImage: `url("${lightWallpaper.url}")` }}
      >
        <Sun className="absolute top-1.5 left-1.5 size-3 text-white/90 drop-shadow" />
      </div>
      <div
        className="bg-cover bg-center"
        style={{ backgroundImage: `url("${darkWallpaper.url}")` }}
      >
        <Moon className="absolute top-1.5 right-1.5 size-3 text-white/90 drop-shadow" />
      </div>
      <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-background/80" />
    </div>
  )
}

type WallpaperGridProps = {
  activeId: string
  wallpapers: UserWallpaper[]
  opfsSupported: boolean
  onSelect: (id: string) => void
  onUpload: (file: File) => Promise<void>
  onRemove: (id: string) => Promise<void>
  onError: (message: string) => void
}

/** Grid of built-in wallpapers, user wallpapers, and the upload tile. */
export function WallpaperGrid({
  activeId,
  wallpapers,
  opfsSupported,
  onSelect,
  onUpload,
  onRemove,
  onError,
}: WallpaperGridProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
      <WallpaperCard
        label="Default System"
        selected={activeId === SYSTEM_WALLPAPER_ID}
        onSelect={() => onSelect(SYSTEM_WALLPAPER_ID)}
        preview={<SystemWallpaperPreview />}
      />
      {BUILTIN_WALLPAPERS.map((wallpaper) => (
        <WallpaperCard
          key={wallpaper.id}
          label={wallpaper.label}
          selected={activeId === wallpaper.id}
          onSelect={() => onSelect(wallpaper.id)}
          preview={
            <img
              src={wallpaper.url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          }
        />
      ))}
      {wallpapers.map((wallpaper) => (
        <UserWallpaperCard
          key={wallpaper.id}
          wallpaper={wallpaper}
          selected={activeId === wallpaper.id}
          onSelect={onSelect}
          onRemove={onRemove}
          onError={onError}
        />
      ))}
      <WallpaperUploadCard
        disabled={!opfsSupported}
        onUpload={onUpload}
        onError={onError}
      />
    </div>
  )
}
