import { create } from "zustand"

/** Reveal stage of the centered Music tray for the current active episode. */
export type MusicTrayPhase =
  "hidden" | "pendingPlayback" | "waitingOsd" | "visible"

type OsdUiStore = {
  /** Whether the Now Playing media card is currently on screen. */
  mediaOpen: boolean
  musicTrayPhase: MusicTrayPhase
  setMediaOpen: (open: boolean) => void
  /** Arms a newly active Music episode or clears it when Music deactivates. */
  syncMusicActive: (active: boolean) => void
  /** Advances an armed episode when its first playback reaches `playing`. */
  markMusicPlaybackStarted: (mediaShown: boolean) => void
}

/**
 * Transient OSD and Music tray visibility shared across shell features. The
 * OSD host owns media-card lifecycle; the tray only reads its reveal phase.
 */
export const useOsdUiStore = create<OsdUiStore>()((set) => ({
  mediaOpen: false,
  musicTrayPhase: "hidden",
  setMediaOpen: (mediaOpen) =>
    set((state) => {
      if (state.mediaOpen === mediaOpen) return state
      if (mediaOpen) return { mediaOpen: true }
      return {
        mediaOpen: false,
        musicTrayPhase:
          state.musicTrayPhase === "waitingOsd"
            ? "visible"
            : state.musicTrayPhase,
      }
    }),
  syncMusicActive: (active) =>
    set((state) => {
      if (!active) {
        return state.musicTrayPhase === "hidden"
          ? state
          : { musicTrayPhase: "hidden" }
      }
      return state.musicTrayPhase === "hidden"
        ? { musicTrayPhase: "pendingPlayback" }
        : state
    }),
  markMusicPlaybackStarted: (mediaShown) =>
    set((state) => {
      if (state.musicTrayPhase !== "pendingPlayback") return state
      return { musicTrayPhase: mediaShown ? "waitingOsd" : "visible" }
    }),
}))
