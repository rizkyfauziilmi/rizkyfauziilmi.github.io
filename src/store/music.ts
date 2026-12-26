import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  cycleRepeatMode,
  restoreCatalogOrder,
  shuffleQueueForNextCycle,
  shuffleQueueKeepingCurrent,
} from "@/lib/music/queue"
import {
  DEFAULT_PLAYER_VOLUME,
  clampPosition,
  createInitialMusicState,
  normalizeMusicState,
  type MusicState,
} from "@/lib/music/state"
import { getTrack, TRACK_IDS } from "@/lib/music/tracks"
import { sanitizeVolume } from "@/lib/music/volume"
import { createPersistStorage } from "@/store/storage"

type MusicStore = MusicState & {
  /** Transient marker for whether the active track used its Loop 1 replay. */
  repeatOnceConsumed: boolean
  activate: () => void
  setCurrentTrack: (id: string, position?: number) => void
  setPosition: (position: number) => void
  markRepeatOnceConsumed: () => void
  toggleShuffle: (random?: () => number) => void
  /**
   * Reorders the queue for a new playback cycle when shuffle is active,
   * keeping the just-finished track from starting the cycle again.
   */
  reshuffleQueueForNextCycle: (random?: () => number) => void
  cycleRepeat: () => void
  setPlayerVolume: (volume: number) => void
  resetPlayback: () => void
}

/**
 * Persists system-wide music state shared by every Music window: queue,
 * active track/position, shuffle/repeat, and player volume. The store never
 * starts playback by itself.
 */
export const useMusicStore = create<MusicStore>()(
  persist(
    (set) => ({
      ...createInitialMusicState(),
      repeatOnceConsumed: false,

      activate: () => set((state) => (state.active ? state : { active: true })),

      setCurrentTrack: (id, position = 0) =>
        set((state) => {
          const track = getTrack(id)
          if (!track) return state
          const queue = state.queue.includes(id)
            ? state.queue
            : [...state.queue, id]
          return {
            active: true,
            queue,
            currentId: id,
            position: clampPosition(position, track.duration),
            repeatOnceConsumed: false,
          }
        }),

      markRepeatOnceConsumed: () =>
        set((state) =>
          state.repeatOnceConsumed ? state : { repeatOnceConsumed: true }
        ),

      setPosition: (position) =>
        set((state) => {
          const track = getTrack(state.currentId)
          if (!track) return state
          const next = clampPosition(position, track.duration)
          if (next === state.position) return state
          return { position: next }
        }),

      toggleShuffle: (random) =>
        set((state) => {
          if (state.shuffle) {
            return { shuffle: false, queue: restoreCatalogOrder(state.queue) }
          }
          return {
            shuffle: true,
            queue: shuffleQueueKeepingCurrent(
              state.queue,
              state.currentId,
              random
            ),
          }
        }),

      reshuffleQueueForNextCycle: (random) =>
        set((state) => {
          if (!state.shuffle || state.queue.length <= 1) return state
          return {
            queue: shuffleQueueForNextCycle(
              state.queue,
              state.currentId,
              random
            ),
          }
        }),

      cycleRepeat: () =>
        set((state) => ({
          repeat: cycleRepeatMode(state.repeat),
          repeatOnceConsumed: false,
        })),

      setPlayerVolume: (volume) =>
        set((state) => {
          const next = sanitizeVolume(volume, DEFAULT_PLAYER_VOLUME)
          if (next === state.playerVolume) return state
          return { playerVolume: next }
        }),

      resetPlayback: () =>
        set({
          active: false,
          queue: [...TRACK_IDS],
          currentId: TRACK_IDS[0],
          position: 0,
          shuffle: false,
          repeat: "off",
          repeatOnceConsumed: false,
        }),
    }),
    {
      name: "music",
      storage: createPersistStorage<MusicState>(),
      partialize: ({
        active,
        queue,
        currentId,
        position,
        shuffle,
        repeat,
        playerVolume,
      }): MusicState => ({
        active,
        queue,
        currentId,
        position,
        shuffle,
        repeat,
        playerVolume,
      }),
      merge: (persistedState, currentState): MusicStore => ({
        ...currentState,
        ...normalizeMusicState(persistedState),
      }),
    }
  )
)
