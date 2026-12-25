import * as React from "react"
import { Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getWallpaperErrorMessage } from "@/lib/wallpapers/validation"

const ACCEPTED_WALLPAPER_TYPES = "image/png,image/jpeg,image/webp"

type WallpaperUploadCardProps = {
  disabled: boolean
  onUpload: (file: File) => Promise<void>
  onError: (message: string) => void
}

/** Tile that opens a file picker and uploads a user wallpaper to OPFS. */
export function WallpaperUploadCard({
  disabled,
  onUpload,
  onError,
}: WallpaperUploadCardProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = React.useState(false)

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files![0]
    event.target.value = ""
    if (!file) return

    setUploading(true)
    try {
      await onUpload(file)
    } catch (error) {
      onError(getWallpaperErrorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="relative">
      <Button
        type="button"
        variant="outline"
        aria-label="Upload wallpaper"
        disabled={disabled || uploading}
        onClick={() => inputRef.current!.click()}
        className="h-full min-h-32 w-full flex-col gap-2 rounded-xl border-dashed p-4 whitespace-normal hover:bg-muted/40"
      >
        {uploading ? (
          <Spinner aria-hidden="true" className="size-5" />
        ) : (
          <Upload aria-hidden="true" className="size-5" />
        )}
        <span className="text-xs font-medium">
          {uploading ? "Uploading..." : "Upload wallpaper"}
        </span>
        <span className="text-center text-[11px] text-muted-foreground">
          PNG, JPEG, or WebP up to 25 MB
        </span>
      </Button>
      <Input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_WALLPAPER_TYPES}
        aria-label="Choose wallpaper file"
        tabIndex={-1}
        onChange={(event) => {
          void handleFileChange(event)
        }}
        className="sr-only"
      />
    </div>
  )
}
