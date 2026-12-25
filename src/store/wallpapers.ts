import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  isBuiltinWallpaperId,
  type UserWallpaper,
} from "@/lib/wallpapers/catalog"
import {
  deleteWallpaperFile,
  isOpfsSupported,
  writeWallpaperFile,
} from "@/lib/wallpapers/opfs"
import {
  BUILTIN_WALLPAPER_DELETE_MESSAGE,
  INVALID_WALLPAPER_IMAGE_MESSAGE,
  OPFS_UNAVAILABLE_MESSAGE,
  WALLPAPER_DELETE_ERROR_MESSAGE,
  WALLPAPER_SAVE_ERROR_MESSAGE,
  canDecodeWallpaperImage,
  getWallpaperFileErrorMessage,
  validateWallpaperFile,
} from "@/lib/wallpapers/validation"
import { createPersistStorage } from "@/store/storage"

export type WallpapersData = {
  selectedId: string | null
  wallpapers: UserWallpaper[]
}

type WallpapersStore = WallpapersData & {
  selectWallpaper: (id: string | null) => void
  addWallpaper: (file: File) => Promise<void>
  removeWallpaper: (id: string) => Promise<void>
}

/**
 * Persists wallpaper metadata and the active selection.
 * Image files live in OPFS; actions keep metadata in sync with file writes.
 */
export const useWallpapersStore = create<WallpapersStore>()(
  persist(
    (set, get) => ({
      selectedId: null,
      wallpapers: [],

      selectWallpaper: (id) =>
        set((state) => {
          if (id === null) return { selectedId: null }
          if (
            isBuiltinWallpaperId(id) ||
            state.wallpapers.some((wallpaper) => wallpaper.id === id)
          ) {
            return { selectedId: id }
          }
          return state
        }),

      addWallpaper: async (file) => {
        const fileError = validateWallpaperFile(file)
        if (fileError) {
          throw new Error(getWallpaperFileErrorMessage(fileError))
        }
        if (!isOpfsSupported()) {
          throw new Error(OPFS_UNAVAILABLE_MESSAGE)
        }
        if (!(await canDecodeWallpaperImage(file))) {
          throw new Error(INVALID_WALLPAPER_IMAGE_MESSAGE)
        }
        const id = crypto.randomUUID()
        try {
          await writeWallpaperFile(id, file)
        } catch {
          throw new Error(WALLPAPER_SAVE_ERROR_MESSAGE)
        }
        const wallpaper: UserWallpaper = {
          id,
          name: file.name,
          mime: file.type,
          filename: id,
          size: file.size,
          createdAt: Date.now(),
        }
        set((state) => ({
          wallpapers: [...state.wallpapers, wallpaper],
          selectedId: id,
        }))
      },

      removeWallpaper: async (id) => {
        if (isBuiltinWallpaperId(id)) {
          throw new Error(BUILTIN_WALLPAPER_DELETE_MESSAGE)
        }
        const target = get().wallpapers.find((wallpaper) => wallpaper.id === id)
        if (!target) return
        try {
          await deleteWallpaperFile(target.filename)
        } catch {
          throw new Error(WALLPAPER_DELETE_ERROR_MESSAGE)
        }
        set((state) => ({
          wallpapers: state.wallpapers.filter(
            (wallpaper) => wallpaper.id !== id
          ),
          selectedId: state.selectedId === id ? null : state.selectedId,
        }))
      },
    }),
    {
      name: "wallpapers",
      storage: createPersistStorage<WallpapersData>(),
      partialize: ({ selectedId, wallpapers }): WallpapersData => ({
        selectedId,
        wallpapers,
      }),
    }
  )
)
