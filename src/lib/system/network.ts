import { Wifi, WifiHigh, WifiLow, type LucideIcon } from "lucide-react"

import { isPasswordHash } from "@/lib/session/password"

export type WifiStrength = 1 | 2 | 3

export type WifiChallenge = {
  prompt: string
}

export type WifiNetwork = {
  id: string
  name: string
  latencyMs: number
  strength: WifiStrength
  passwordHash?: string
  challenge?: WifiChallenge
}

export const WIFI_NETWORKS: WifiNetwork[] = [
  {
    id: "kyranet",
    name: "KyraNet",
    latencyMs: 250,
    strength: 3,
  },
  {
    id: "math-lab-5g",
    name: "MathLab_5G",
    latencyMs: 420,
    strength: 3,
    // Answer: 144
    passwordHash:
      "5ec1a0c99d428601ce42b407ae9c675e0836a8ba591c8ca6e2a2cf5563d97ff0",
    challenge: {
      prompt: "Calculate: (18 / 3)² × 4",
    },
  },
  {
    id: "quiz-master",
    name: "QuizMaster_Guest",
    latencyMs: 680,
    strength: 2,
    // Answer: mercury
    passwordHash:
      "b769a6983b42d565e79bb4f3f534623453f301d39784e57804a649a67ea05327",
    challenge: {
      prompt: "Which planet is closest to the Sun?",
    },
  },
  {
    id: "wifi-mantan",
    name: "Wifi Mantan",
    latencyMs: 5000,
    strength: 1,
    // Answer: move on
    passwordHash:
      "bead11588ac2eba763c01f46e117386b78f6a34a36d84905906a5b0acd1636d4",
    challenge: {
      prompt: "What should you do after a breakup?",
    },
  },
]

export const DEFAULT_WIFI_NETWORK_ID = "kyranet"

const WIFI_SIGNAL_ICONS: Record<WifiStrength, LucideIcon> = {
  1: WifiLow,
  2: WifiHigh,
  3: Wifi,
}

export function getWifiSignalIcon(
  strength: WifiStrength | undefined
): LucideIcon {
  return strength === undefined ? Wifi : WIFI_SIGNAL_ICONS[strength]
}

export function getWifiNetwork(id: string | null | undefined) {
  if (!id) return undefined
  return WIFI_NETWORKS.find((network) => network.id === id)
}

export function getWifiLatency(id: string | null | undefined): number {
  return getWifiNetwork(id)?.latencyMs ?? 0
}

export async function isWifiPassword(network: WifiNetwork, answer: string) {
  if (!network.passwordHash) return true
  return isPasswordHash(answer.trim().toLowerCase(), network.passwordHash)
}

export function canConnectWifi(
  network: WifiNetwork,
  unlockedWifiIds: string[]
) {
  return !network.passwordHash || unlockedWifiIds.includes(network.id)
}
