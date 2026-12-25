import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  SYSTEM_WALLPAPER_ID,
  isBuiltinWallpaperId,
  type UserWallpaper,
} from "@/lib/wallpapers/catalog"
import { normalizeWallpaperFit, type WallpaperFit } from "@/lib/wallpapers/fit"
import {
  deleteWallpaperFile,
  isOpfsSupported,
  writeWallpaperFile,
} from "@/lib/wallpapers/opfs"
import {
  canRunSlideshow,
  getNextSlideshowId,
  getSlideshowWallpaperIds,
  normalizeSlideshowInterval,
} from "@/lib/wallpapers/slideshow"
import {
  INITIAL_WALLPAPERS_DATA,
  normalizeWallpapersData,
  type WallpapersData,
} from "@/lib/wallpapers/state"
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

export type { WallpapersData } from "@/lib/wallpapers/state"

type WallpapersStore = WallpapersData & {
  nextSlideAt: number | null
  selectWallpaper: (id: string) => void
  setFit: (fit: WallpaperFit) => void
  setSlideshowEnabled: (enabled: boolean) => void
  setSlideshowInterval: (ms: number) => void
  scheduleSlideshow: (now: number) => void
  advanceSlideshow: (now: number) => void
  addWallpaper: (file: File) => Promise<void>
  removeWallpaper: (id: string) => Promise<void>
}

/**
 * Persists wallpaper metadata, active selection, fit mode, and slideshow
 * settings. Image files live in OPFS; actions keep metadata in sync with
 * file writes and the slideshow schedule only rotates user wallpapers.
 */
export const useWallpapersStore = create<WallpapersStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_WALLPAPERS_DATA,
      nextSlideAt: null,

      selectWallpaper: (id) =>
        set((state) => {
          if (
            !isBuiltinWallpaperId(id) &&
            !state.wallpapers.some((wallpaper) => wallpaper.id === id)
          ) {
            return state
          }
          return {
            selectedId: id,
            ...(state.slideshowEnabled
              ? { nextSlideAt: Date.now() + state.slideshowIntervalMs }
              : {}),
          }
        }),

      setFit: (fit) => set({ fit: normalizeWallpaperFit(fit) }),

      setSlideshowEnabled: (enabled) =>
        set((state) => {
          if (!enabled) {
            return { slideshowEnabled: false, nextSlideAt: null }
          }
          const eligible = getSlideshowWallpaperIds(state.wallpapers)
          if (!canRunSlideshow(eligible.length)) return state
          const selectedId = eligible.includes(state.selectedId)
            ? state.selectedId
            : eligible[0]!
          return {
            slideshowEnabled: true,
            selectedId,
            nextSlideAt: Date.now() + state.slideshowIntervalMs,
          }
        }),

      setSlideshowInterval: (ms) =>
        set((state) => {
          const slideshowIntervalMs = normalizeSlideshowInterval(ms)
          return {
            slideshowIntervalMs,
            nextSlideAt: state.slideshowEnabled
              ? Date.now() + slideshowIntervalMs
              : null,
          }
        }),

      scheduleSlideshow: (now) =>
        set((state) => {
          if (!state.slideshowEnabled) {
            return state.nextSlideAt === null ? state : { nextSlideAt: null }
          }
          const eligible = getSlideshowWallpaperIds(state.wallpapers)
          if (!canRunSlideshow(eligible.length)) {
            return {
              slideshowEnabled: false,
              nextSlideAt: null,
              selectedId:
                isBuiltinWallpaperId(state.selectedId) ||
                eligible.includes(state.selectedId)
                  ? state.selectedId
                  : SYSTEM_WALLPAPER_ID,
            }
          }
          const selectedId = eligible.includes(state.selectedId)
            ? state.selectedId
            : eligible[0]!
          return {
            selectedId,
            nextSlideAt: now + state.slideshowIntervalMs,
          }
        }),

      advanceSlideshow: (now) =>
        set((state) => {
          if (!state.slideshowEnabled) return state
          const eligible = getSlideshowWallpaperIds(state.wallpapers)
          if (!canRunSlideshow(eligible.length)) {
            return {
              slideshowEnabled: false,
              nextSlideAt: null,
              selectedId:
                isBuiltinWallpaperId(state.selectedId) ||
                eligible.includes(state.selectedId)
                  ? state.selectedId
                  : SYSTEM_WALLPAPER_ID,
            }
          }
          const nextId = getNextSlideshowId(state.selectedId, eligible)!
          return {
            selectedId: nextId,
            nextSlideAt: now + state.slideshowIntervalMs,
          }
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
          ...(state.slideshowEnabled
            ? { nextSlideAt: Date.now() + state.slideshowIntervalMs }
            : {}),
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
        set((state) => {
          const wallpapers = state.wallpapers.filter(
            (wallpaper) => wallpaper.id !== id
          )
          const removedSelected = state.selectedId === id
          const eligible = getSlideshowWallpaperIds(wallpapers)

          if (state.slideshowEnabled && !canRunSlideshow(eligible.length)) {
            return {
              wallpapers,
              slideshowEnabled: false,
              nextSlideAt: null,
              selectedId: removedSelected
                ? (eligible[0] ?? SYSTEM_WALLPAPER_ID)
                : state.selectedId,
            }
          }

          if (!removedSelected) return { wallpapers }

          if (state.slideshowEnabled) {
            return {
              wallpapers,
              selectedId: eligible[0]!,
              nextSlideAt: Date.now() + state.slideshowIntervalMs,
            }
          }

          return { wallpapers, selectedId: SYSTEM_WALLPAPER_ID }
        })
      },
    }),
    {
      name: "wallpapers",
      storage: createPersistStorage<WallpapersData>(),
      partialize: ({
        selectedId,
        wallpapers,
        fit,
        slideshowEnabled,
        slideshowIntervalMs,
      }): WallpapersData => ({
        selectedId,
        wallpapers,
        fit,
        slideshowEnabled,
        slideshowIntervalMs,
      }),
      merge: (persistedState, currentState): WallpapersStore => ({
        ...currentState,
        ...normalizeWallpapersData(persistedState),
      }),
    }
  )
)
