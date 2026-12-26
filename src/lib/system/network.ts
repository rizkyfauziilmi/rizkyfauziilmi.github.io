import { isPasswordHash } from "@/lib/session/password"

/** Signal strength tier: 1 (weak), 2 (medium), or 3 (strong). */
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

/** Declared Wi-Fi catalog. Locked networks include a question prompt and answer hash. */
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

/** Default network selected on a fresh session. */
export const DEFAULT_WIFI_NETWORK_ID = "kyranet"

/** Looks up a Wi-Fi network by id, returning `undefined` for empty or unknown ids. */
export function getWifiNetwork(id: string | null | undefined) {
  if (!id) return undefined
  return WIFI_NETWORKS.find((network) => network.id === id)
}

/** Returns the simulated latency in milliseconds, or `0` when disconnected. */
export function getWifiLatency(id: string | null | undefined): number {
  return getWifiNetwork(id)?.latencyMs ?? 0
}

/**
 * Verifies the answer to a locked network's challenge.
 * Open networks accept any answer; locked answers are trimmed and lowercased.
 */
export async function isWifiPassword(network: WifiNetwork, answer: string) {
  if (!network.passwordHash) return true
  return isPasswordHash(answer.trim().toLowerCase(), network.passwordHash)
}

/** Open networks and previously unlocked networks are eligible to connect. */
export function canConnectWifi(
  network: WifiNetwork,
  unlockedWifiIds: string[]
) {
  return !network.passwordHash || unlockedWifiIds.includes(network.id)
}

type WifiConnectionState = {
  wifi: boolean
  wifiNetworkId: string | null
}

/**
 * Returns the active network id only when Wi-Fi is enabled and the id exists
 * in the catalog; otherwise returns `null`.
 */
export function getConnectedWifiNetworkId({
  wifi,
  wifiNetworkId,
}: WifiConnectionState): string | null {
  if (!wifi) return null
  return getWifiNetwork(wifiNetworkId)?.id ?? null
}

/** Whether the simulated device has an active, known Wi-Fi connection. */
export function isWifiConnected(state: WifiConnectionState): boolean {
  return getConnectedWifiNetworkId(state) !== null
}

/** User-facing Wi-Fi connection summary shared by Settings and Control Center. */
export function getWifiConnectionStatus({
  wifi,
  wifiNetworkId,
}: WifiConnectionState) {
  if (!wifi) return "Wi-Fi is off"
  const network = getWifiNetwork(wifiNetworkId)
  return network ? `Connected to ${network.name}` : "Not connected"
}
