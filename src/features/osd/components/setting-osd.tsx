import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  Bluetooth,
  BluetoothOff,
  Coffee,
  Fingerprint,
  MoonStar,
  Plane,
  Sun,
  SunMoon,
  Volume1,
  Volume2,
  VolumeX,
  WifiOff,
  type LucideIcon,
} from "lucide-react"

import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { getWifiSignalIcon } from "@/components/wifi-signal-icon"
import { NowPlayingOsd } from "@/features/osd/components/now-playing-osd"
import { getWifiNetwork, type WifiStrength } from "@/lib/system/network"
import type { OsdEventKey } from "@/lib/system/osd"
import { subscribeThemeAction } from "@/lib/system/theme-action"

import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useOsdUiStore } from "@/store/osd"
import { useSettingsStore, type SettingsData } from "@/store/settings"

const SETTING_OSD_DURATION_MS = 1800
const MEDIA_OSD_DURATION_MS = 4500

/** Normalized setting change rendered by the OSD, with airplane taking precedence. */
export type SettingOsdEvent =
  | {
      type:
        | "bluetooth"
        | "airplane"
        | "nightLight"
        | "caffeine"
        | "fingerprint"
        | "theme"
      enabled: boolean
    }
  | {
      type: "wifi"
      enabled: boolean
      networkName?: string
      strength?: WifiStrength
    }
  | { type: "volume" | "musicVolume" | "brightness"; value: number }

/**
 * Diffs two settings snapshots into at most one OSD event.
 * Wi-Fi connection changes include the network name/strength, and airplane
 * mode is checked first so its induced Wi-Fi/Bluetooth changes stay quiet.
 */
export function getSettingOsdEvent(
  previous: SettingsData,
  next: SettingsData
): SettingOsdEvent | null {
  if (previous.airplane !== next.airplane) {
    return { type: "airplane", enabled: next.airplane }
  }
  if (
    previous.wifi !== next.wifi ||
    previous.wifiNetworkId !== next.wifiNetworkId
  ) {
    const previousNetwork = getWifiNetwork(previous.wifiNetworkId)
    const nextNetwork = getWifiNetwork(next.wifiNetworkId)
    const previousConnected = previous.wifi && Boolean(previousNetwork)
    const nextConnected = next.wifi && Boolean(nextNetwork)
    if (
      previousConnected !== nextConnected ||
      (nextConnected && previous.wifiNetworkId !== next.wifiNetworkId)
    ) {
      if (nextConnected && nextNetwork) {
        return {
          type: "wifi",
          enabled: true,
          networkName: nextNetwork.name,
          strength: nextNetwork.strength,
        }
      }
      return {
        type: "wifi",
        enabled: false,
        networkName: previousNetwork?.name,
        strength: previousNetwork?.strength,
      }
    }
    if (previous.wifi !== next.wifi) {
      return { type: "wifi", enabled: next.wifi }
    }
  }
  if (previous.bluetooth !== next.bluetooth) {
    return { type: "bluetooth", enabled: next.bluetooth }
  }
  if (previous.nightLight !== next.nightLight) {
    return { type: "nightLight", enabled: next.nightLight }
  }
  if (previous.caffeine !== next.caffeine) {
    return { type: "caffeine", enabled: next.caffeine }
  }
  if (previous.fingerprintEnabled !== next.fingerprintEnabled) {
    return { type: "fingerprint", enabled: next.fingerprintEnabled }
  }
  if (previous.volume !== next.volume) {
    return { type: "volume", value: next.volume }
  }
  if (previous.brightness !== next.brightness) {
    return { type: "brightness", value: next.brightness }
  }
  return null
}

function toggleDetail(enabled: boolean) {
  return enabled ? "Turned on" : "Turned off"
}

function getVolumeIcon(value: number) {
  return value === 0 ? VolumeX : value < 50 ? Volume1 : Volume2
}

/** Maps an OSD event to its icon, title, and detail copy. */
export function getSettingOsdContent(event: SettingOsdEvent): {
  Icon: LucideIcon
  title: string
  detail: string
} {
  switch (event.type) {
    case "wifi":
      return {
        Icon: event.enabled ? getWifiSignalIcon(event.strength) : WifiOff,
        title: "Wi-Fi",
        detail: event.enabled
          ? event.networkName
            ? `Connected to ${event.networkName}`
            : "Turned on"
          : event.networkName
            ? `Disconnected from ${event.networkName}`
            : "Turned off",
      }
    case "bluetooth":
      return {
        Icon: event.enabled ? Bluetooth : BluetoothOff,
        title: "Bluetooth",
        detail: toggleDetail(event.enabled),
      }
    case "airplane":
      return {
        Icon: Plane,
        title: "Airplane mode",
        detail: toggleDetail(event.enabled),
      }
    case "nightLight":
      return {
        Icon: MoonStar,
        title: "Night light",
        detail: toggleDetail(event.enabled),
      }
    case "caffeine":
      return {
        Icon: Coffee,
        title: "Caffeine",
        detail: toggleDetail(event.enabled),
      }
    case "fingerprint":
      return {
        Icon: Fingerprint,
        title: "Fingerprint",
        detail: event.enabled ? "Enabled" : "Disabled",
      }
    case "theme":
      return {
        Icon: SunMoon,
        title: "Dark mode",
        detail: toggleDetail(event.enabled),
      }
    case "volume":
      return {
        Icon: getVolumeIcon(event.value),
        title: "System volume",
        detail: `${Math.round(event.value)}%`,
      }
    case "musicVolume":
      return {
        Icon: getVolumeIcon(event.value),
        title: "Music volume",
        detail: `${Math.round(event.value)}%`,
      }
    case "brightness":
      return {
        Icon: Sun,
        title: "Brightness",
        detail: `${Math.round(event.value)}%`,
      }
  }
}

type ActiveOsd =
  | { kind: "setting"; event: SettingOsdEvent; nonce: number }
  | { kind: "media"; nonce: number }

function isOsdKeyEnabled(
  state: Pick<SettingsData, "osdEnabled" | "osdEvents">,
  key: OsdEventKey
) {
  return state.osdEnabled && state.osdEvents[key]
}

/**
 * Unified top-center OSD host for setting changes and Now Playing. Setting
 * events show for 1.8s and take priority over media; entering `playing` on a
 * different track shows a 4.5s media card that stays visible while hovered or
 * focused. Entering `loading` dismisses an active media card so switching
 * tracks never shows the next card before playback starts; setting cards are
 * untouched. Each event replaces the current card and restarts the timer.
 */
export function SettingOsd() {
  const [active, setActive] = React.useState<ActiveOsd | null>(null)
  const [pointerInside, setPointerInside] = React.useState(false)
  const [focusInside, setFocusInside] = React.useState(false)
  const activeRef = React.useRef<ActiveOsd | null>(null)
  const activeKindRef = React.useRef<ActiveOsd["kind"] | null>(null)
  const nonceRef = React.useRef(0)
  const lastMediaTrackRef = React.useRef<string | null>(null)

  const showSetting = React.useCallback((nextEvent: SettingOsdEvent) => {
    activeKindRef.current = "setting"
    useOsdUiStore.getState().setMediaOpen(false)
    nonceRef.current += 1
    const nextActive: ActiveOsd = {
      kind: "setting",
      event: nextEvent,
      nonce: nonceRef.current,
    }
    activeRef.current = nextActive
    setPointerInside(false)
    setFocusInside(false)
    setActive(nextActive)
  }, [])

  const showMedia = React.useCallback(() => {
    if (activeKindRef.current === "setting") return false
    activeKindRef.current = "media"
    useOsdUiStore.getState().setMediaOpen(true)
    nonceRef.current += 1
    const nextActive: ActiveOsd = { kind: "media", nonce: nonceRef.current }
    activeRef.current = nextActive
    setActive(nextActive)
    return true
  }, [])

  const dismissActive = React.useCallback(() => {
    activeRef.current = null
    activeKindRef.current = null
    useOsdUiStore.getState().setMediaOpen(false)
    nonceRef.current += 1
    setPointerInside(false)
    setFocusInside(false)
    setActive(null)
  }, [])

  const dismissMedia = React.useCallback(() => {
    if (activeKindRef.current !== "media") return
    dismissActive()
  }, [dismissActive])

  React.useEffect(() => {
    useOsdUiStore.getState().syncMusicActive(useMusicStore.getState().active)
    const unsubscribeSettings = useSettingsStore.subscribe(
      (state, previousState) => {
        const current = activeRef.current
        if (current) {
          const activeKey: OsdEventKey =
            current.kind === "media" ? "media" : current.event.type
          if (!isOsdKeyEnabled(state, activeKey)) dismissActive()
        }
        // Scheduled Night Light syncs share the settings store but are not
        // user actions, so they must never open an OSD card.
        if (
          previousState.nightLightSyncRevision !== state.nightLightSyncRevision
        ) {
          return
        }
        const nextEvent = getSettingOsdEvent(previousState, state)
        if (!nextEvent || !isOsdKeyEnabled(state, nextEvent.type)) return
        showSetting(nextEvent)
      }
    )
    const unsubscribePlayback = useMusicPlaybackStore.subscribe(
      (state, previousState) => {
        if (state.status === "loading") {
          if (previousState.status !== "loading") dismissMedia()
          return
        }
        if (state.status !== "playing" || previousState.status === "playing") {
          return
        }
        const currentTrackId = useMusicStore.getState().currentId
        if (currentTrackId === lastMediaTrackRef.current) {
          useOsdUiStore.getState().markMusicPlaybackStarted(false)
          return
        }
        // Mark the track even when suppressed so resuming it later does not
        // surface a delayed Now Playing OSD.
        lastMediaTrackRef.current = currentTrackId
        if (!isOsdKeyEnabled(useSettingsStore.getState(), "media")) {
          useOsdUiStore.getState().markMusicPlaybackStarted(false)
          return
        }
        const mediaShown = showMedia()
        useOsdUiStore.getState().markMusicPlaybackStarted(mediaShown)
      }
    )
    const unsubscribeMusic = useMusicStore.subscribe((state, previousState) => {
      if (state.active !== previousState.active) {
        // A new Music episode starts fresh, so its first playback announces
        // the track again even when it is the same one played previously.
        if (!state.active) lastMediaTrackRef.current = null
        useOsdUiStore.getState().syncMusicActive(state.active)
      }
      if (
        !state.active ||
        state.playerVolume === previousState.playerVolume ||
        !isOsdKeyEnabled(useSettingsStore.getState(), "musicVolume")
      ) {
        return
      }
      showSetting({ type: "musicVolume", value: state.playerVolume })
    })

    return () => {
      unsubscribeSettings()
      unsubscribePlayback()
      unsubscribeMusic()
      useOsdUiStore.getState().setMediaOpen(false)
    }
  }, [dismissActive, dismissMedia, showMedia, showSetting])

  React.useEffect(
    () =>
      subscribeThemeAction((resolvedTheme) => {
        if (!isOsdKeyEnabled(useSettingsStore.getState(), "theme")) return
        showSetting({ type: "theme", enabled: resolvedTheme === "dark" })
      }),
    [showSetting]
  )

  React.useEffect(() => {
    if (!active) return
    const held = active.kind === "media" && (pointerInside || focusInside)
    if (held) return

    const duration =
      active.kind === "media" ? MEDIA_OSD_DURATION_MS : SETTING_OSD_DURATION_MS
    const timeout = window.setTimeout(() => {
      if (activeRef.current?.nonce !== active.nonce) return
      dismissActive()
    }, duration)
    return () => window.clearTimeout(timeout)
  }, [active, dismissActive, pointerInside, focusInside])

  const settingContent =
    active?.kind === "setting" ? getSettingOsdContent(active.event) : null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[90] flex justify-center px-4">
      <AnimatePresence mode="wait">
        {active?.kind === "setting" && settingContent ? (
          <motion.div
            // Key only by event type so continuous value changes (system
            // volume and brightness sliders) update in place instead of
            // queuing exit/enter animations behind AnimatePresence.
            key={active.event.type}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <Card variant="osd">
              <settingContent.Icon className="size-5" aria-hidden="true" />
              <div className="flex flex-col">
                <CardTitle className="text-sm leading-tight font-medium">
                  {settingContent.title}
                </CardTitle>
                <CardDescription className="text-xs tabular-nums">
                  {settingContent.detail}
                </CardDescription>
              </div>
            </Card>
          </motion.div>
        ) : active?.kind === "media" ? (
          <motion.div
            key="media"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="pointer-events-auto"
            onPointerEnter={() => setPointerInside(true)}
            onPointerLeave={() => setPointerInside(false)}
            onFocusCapture={() => setFocusInside(true)}
            onBlurCapture={(event) => {
              const next = event.relatedTarget as Node | null
              if (!next || !event.currentTarget.contains(next)) {
                setFocusInside(false)
              }
            }}
          >
            <Card variant="osd">
              <NowPlayingOsd />
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
