import * as React from "react"
import { FitAddon } from "@xterm/addon-fit"
import { Terminal, type ITheme } from "@xterm/xterm"

import { musicEngine } from "@/lib/music/engine"
import { getTrack } from "@/lib/music/tracks"
import { isWifiConnected } from "@/lib/system/network"
import type { ResolvedTheme } from "@/lib/system/theme"
import type {
  TerminalEffect,
  TerminalTuiId,
} from "@/lib/terminal/terminal-shell"
import {
  SpectrumTuiSession,
  type SpectrumTuiMusic,
} from "@/lib/terminal/spectrum-tui-session"
import {
  SPECTRUM_TUI_SEEK_STEP_SECONDS,
  SPECTRUM_TUI_VOLUME_STEP,
} from "@/lib/terminal/spectrum-tui"
import {
  getClockNow,
  getDateFormat,
  getShowSeconds,
  getTimeFormat,
} from "@/store/clock"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"
import { useTerminalStore } from "@/store/terminal"

type UseXtermOptions = {
  windowId: string
  username: string
  focused: boolean
  onEffect: (effect: TerminalEffect) => void
}

function readToken(element: HTMLElement, name: string) {
  const value = getComputedStyle(element).getPropertyValue(name).trim()
  return value || undefined
}

function colorWithAlpha(value: string | undefined, alpha: number) {
  const match = value?.match(/^#([0-9a-f]{6})$/i)
  if (!match) return undefined
  const color = Number.parseInt(match[1], 16)
  return `rgba(${(color >> 16) & 255}, ${(color >> 8) & 255}, ${color & 255}, ${alpha})`
}

// xterm reads concrete colors instead of CSS variables. Scrollbar colors need
// rgba because xterm composites them over the terminal background.
function readTerminalTheme(element: HTMLElement): ITheme {
  const background = readToken(element, "--inset")
  const foreground = readToken(element, "--foreground")
  const primary = readToken(element, "--primary")
  const primaryForeground = readToken(element, "--primary-foreground")
  const muted = readToken(element, "--muted-foreground")
  const rose = readToken(element, "--rose")
  const mint = readToken(element, "--mint")
  const sky = readToken(element, "--sky")
  const violet = readToken(element, "--violet")

  return {
    background,
    foreground,
    cursor: primary,
    cursorAccent: background,
    selectionBackground: primary,
    selectionForeground: primaryForeground,
    scrollbarSliderBackground: colorWithAlpha(foreground, 0.18),
    scrollbarSliderHoverBackground: colorWithAlpha(foreground, 0.32),
    scrollbarSliderActiveBackground: colorWithAlpha(foreground, 0.45),
    black: muted,
    red: rose,
    green: mint,
    yellow: primary,
    blue: sky,
    magenta: violet,
    cyan: sky,
    white: foreground,
    brightBlack: muted,
    brightRed: rose,
    brightGreen: mint,
    brightYellow: primary,
    brightBlue: sky,
    brightMagenta: violet,
    brightCyan: sky,
    brightWhite: foreground,
  }
}

// Read the live DOM class at input time because `theme` commands and the
// global `d` shortcut can change the theme between React renders.
function readActiveTheme(): ResolvedTheme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

/**
 * Mounts an xterm instance for a terminal window and binds it to the store.
 * Replays the persisted transcript, forwards raw input to the pure shell,
 * re-themes on light/dark changes, and re-fits on resize/font load. Returns the
 * container ref to attach to the DOM.
 */
export function useXterm({
  windowId,
  username,
  focused,
  onEffect,
}: UseXtermOptions) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const terminalRef = React.useRef<Terminal | null>(null)
  const onEffectRef = React.useRef(onEffect)

  React.useEffect(() => {
    onEffectRef.current = onEffect
  }, [onEffect])

  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const session = useTerminalStore
      .getState()
      .ensureSession(windowId, username)
    const terminal = new Terminal({
      cursorBlink: true,
      cursorStyle: "bar",
      cursorWidth: 2,
      fontFamily: '"Geist Mono Variable", ui-monospace, monospace',
      fontSize: 13,
      lineHeight: 1.35,
      scrollback: 500,
      theme: readTerminalTheme(container),
    })
    const fitAddon = new FitAddon()
    terminal.loadAddon(fitAddon)
    terminal.open(container)
    terminalRef.current = terminal

    const fit = () => {
      try {
        fitAddon.fit()
      } catch {
        // The container can be unmeasurable while the window is animating.
      }
    }

    fit()
    // Replay the persisted transcript so a reload/remount restores the screen.
    terminal.write(session.transcript)

    let tui: SpectrumTuiSession | null = null

    const readWifiConnected = () => isWifiConnected(useSettingsStore.getState())

    const readMusic = (): SpectrumTuiMusic => {
      const music = useMusicStore.getState()
      const playback = useMusicPlaybackStore.getState()
      const track = music.currentId ? getTrack(music.currentId) : undefined
      return {
        active: music.active,
        wifiConnected: readWifiConnected(),
        status: playback.status,
        currentTime: playback.currentTime,
        duration: playback.duration,
        playerVolume: music.playerVolume,
        repeat: music.repeat,
        shuffle: music.shuffle,
        track: track
          ? {
              title: track.title,
              artist: track.artist,
              duration: track.duration,
            }
          : null,
      }
    }

    const startTui = () => {
      tui?.dispose()
      const next = new SpectrumTuiSession({
        write: (data, callback) => terminal.write(data, callback),
        getSize: () => ({ cols: terminal.cols, rows: terminal.rows }),
        getAudioGraph: () => musicEngine.getAudioGraph(),
        getGain: () => musicEngine.getGain(),
        getMusic: readMusic,
        isReducedMotion: () =>
          window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        subscribe: (listener) => {
          const unsubscribeMusic = useMusicStore.subscribe(listener)
          const unsubscribePlayback = useMusicPlaybackStore.subscribe(listener)
          let lastWifiConnected = readWifiConnected()
          const unsubscribeSettings = useSettingsStore.subscribe(() => {
            const nextWifiConnected = readWifiConnected()
            if (nextWifiConnected === lastWifiConnected) return
            lastWifiConnected = nextWifiConnected
            listener()
          })
          return () => {
            unsubscribeMusic()
            unsubscribePlayback()
            unsubscribeSettings()
          }
        },
        onControl: (control) => {
          const playback = useMusicPlaybackStore.getState()
          const music = useMusicStore.getState()
          switch (control) {
            case "toggle-play":
              playback.togglePlay()
              break
            case "next":
              playback.next()
              break
            case "previous":
              playback.previous()
              break
            case "seek-backward":
              playback.seek(
                playback.currentTime - SPECTRUM_TUI_SEEK_STEP_SECONDS
              )
              break
            case "seek-forward":
              playback.seek(
                playback.currentTime + SPECTRUM_TUI_SEEK_STEP_SECONDS
              )
              break
            case "volume-down":
              music.setPlayerVolume(
                music.playerVolume - SPECTRUM_TUI_VOLUME_STEP
              )
              break
            case "volume-up":
              music.setPlayerVolume(
                music.playerVolume + SPECTRUM_TUI_VOLUME_STEP
              )
              break
            case "cycle-repeat":
              music.cycleRepeat()
              break
            case "toggle-shuffle":
              music.toggleShuffle()
              break
          }
        },
        onExit: () => {
          if (tui !== next) return
          tui = null
          useTerminalStore.getState().setActiveTui(windowId, null)
        },
      })
      tui = next
      next.start()
    }

    // Minimizing a window or hiding a Code terminal unmounts this surface.
    // Resume the TUI from the persisted session marker when it mounts again.
    if ((session.activeTui ?? null) === "spectrum") startTui()

    const resizeDisposable = terminal.onResize(() => {
      tui?.resize()
    })

    // xterm emits raw keys; active TUIs consume them before the shell sees them.
    const dataDisposable = terminal.onData((data) => {
      if (tui) {
        tui.handleInput(data)
        return
      }
      const result = useTerminalStore.getState().processInput(windowId, data, {
        now: new Date(getClockNow()),
        realNow: new Date(),
        timeFormat: getTimeFormat(),
        showSeconds: getShowSeconds(),
        dateFormat: getDateFormat(),
        theme: readActiveTheme(),
      })
      if (!result) return
      if (result.output) {
        terminal.write(result.output)
      }
      let launchTui: TerminalTuiId | null = null
      for (const effect of result.effects) {
        if (effect.type === "launchTui") {
          launchTui = effect.id
          continue
        }
        onEffectRef.current(effect)
      }
      if (launchTui) {
        useTerminalStore.getState().setActiveTui(windowId, launchTui)
        startTui()
      }
    })

    const resizeObserver = new ResizeObserver(fit)
    resizeObserver.observe(container)

    // xterm does not observe CSS variables, so rebuild its theme when the html
    // class flips between light and dark.
    const themeObserver = new MutationObserver(() => {
      terminal.options.theme = readTerminalTheme(container)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })

    let active = true
    // Webfont swap changes glyph width, so re-fit once fonts finish loading.
    void document.fonts.ready.then(() => {
      if (active) fit()
    })

    return () => {
      active = false
      tui?.dispose()
      tui = null
      dataDisposable.dispose()
      resizeDisposable.dispose()
      resizeObserver.disconnect()
      themeObserver.disconnect()
      terminalRef.current = null
      terminal.dispose()
      container.replaceChildren()
    }
  }, [windowId, username])

  React.useEffect(() => {
    if (focused) {
      terminalRef.current?.focus()
    }
  }, [focused])

  return containerRef
}
