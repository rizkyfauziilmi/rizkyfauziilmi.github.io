import * as React from "react"
import { ImageOff, Trash2 } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { WallpaperCard } from "@/features/settings/components/wallpaper-card"
import { useWallpaperUrl } from "@/hooks/use-wallpaper-url"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { getWallpaperErrorMessage } from "@/lib/wallpapers/validation"

type UserWallpaperCardProps = {
  wallpaper: UserWallpaper
  selected: boolean
  onSelect: (id: string) => void
  onRemove: (id: string) => Promise<void>
  onError: (message: string) => void
}

/** User wallpaper tile that loads its OPFS preview and offers deletion. */
export function UserWallpaperCard({
  wallpaper,
  selected,
  onSelect,
  onRemove,
  onError,
}: UserWallpaperCardProps) {
  const { url, loading } = useWallpaperUrl(wallpaper.id)
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)

  const handleConfirmDelete = async () => {
    setConfirmOpen(false)
    setDeleting(true)
    try {
      await onRemove(wallpaper.id)
    } catch (error) {
      setDeleting(false)
      onError(getWallpaperErrorMessage(error))
    }
  }

  let preview: React.ReactNode
  if (loading) {
    preview = <Skeleton className="size-full rounded-none" />
  } else if (url) {
    preview = (
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        className="size-full object-cover"
      />
    )
  } else {
    preview = (
      <div
        aria-hidden="true"
        className="flex size-full flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground"
      >
        <ImageOff className="size-5" />
        <span>Unavailable</span>
      </div>
    )
  }

  return (
    <>
      <WallpaperCard
        label={wallpaper.name}
        selected={selected}
        disabled={loading || !url}
        onSelect={() => onSelect(wallpaper.id)}
        preview={preview}
        action={
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            aria-label={`Delete ${wallpaper.name}`}
            disabled={deleting}
            onClick={() => setConfirmOpen(true)}
            className="absolute top-3 right-3 shadow-sm"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        }
      />
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete wallpaper?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes &ldquo;{wallpaper.name}&rdquo; from your wallpapers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                void handleConfirmDelete()
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
