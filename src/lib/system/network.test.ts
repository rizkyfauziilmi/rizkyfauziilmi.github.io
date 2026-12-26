import {
  DEFAULT_WIFI_NETWORK_ID,
  WIFI_NETWORKS,
  canConnectWifi,
  getConnectedWifiNetworkId,
  getWifiConnectionStatus,
  getWifiLatency,
  getWifiNetwork,
  isWifiConnected,
  isWifiPassword,
} from "@/lib/system/network"

describe("wifi networks", () => {
  it("resolves networks and their synthetic load latency", () => {
    expect(getWifiNetwork(DEFAULT_WIFI_NETWORK_ID)?.name).toBe("KyraNet")
    expect(getWifiNetwork("math-lab-5g")?.name).toBe("MathLab_5G")
    expect(getWifiNetwork("quiz-master")?.name).toBe("QuizMaster_Guest")
    expect(getWifiNetwork("wifi-mantan")?.name).toBe("Wifi Mantan")
    expect(getWifiLatency("wifi-mantan")).toBe(5000)
    expect(getWifiLatency("wifi-mantan")).toBeGreaterThan(
      getWifiLatency(DEFAULT_WIFI_NETWORK_ID)
    )
    expect(getWifiLatency("unknown")).toBe(0)
    expect(getWifiLatency(null)).toBe(0)
    expect(new Set(WIFI_NETWORKS.map((network) => network.id)).size).toBe(
      WIFI_NETWORKS.length
    )
  })

  it("verifies challenge answers against the stored password hash", async () => {
    const answers: Record<string, string> = {
      "math-lab-5g": "144",
      "quiz-master": "mercury",
      "wifi-mantan": "move on",
    }

    expect(WIFI_NETWORKS).toHaveLength(4)
    for (const network of WIFI_NETWORKS) {
      const answer = answers[network.id]
      if (answer === undefined) {
        expect(network.passwordHash).toBeUndefined()
        expect(await isWifiPassword(network, "anything")).toBe(true)
        continue
      }
      expect(network.passwordHash).toMatch(/^[0-9a-f]{64}$/)
      expect(network.challenge).toBeDefined()
      expect(await isWifiPassword(network, answer)).toBe(true)
      expect(await isWifiPassword(network, ` ${answer.toUpperCase()} `)).toBe(
        true
      )
      expect(await isWifiPassword(network, `${answer}-wrong`)).toBe(false)
    }
  })

  it("checks whether a network can connect without a password prompt", () => {
    const open = getWifiNetwork(DEFAULT_WIFI_NETWORK_ID)!
    const locked = getWifiNetwork("quiz-master")!

    expect(canConnectWifi(open, [])).toBe(true)
    expect(canConnectWifi(locked, [])).toBe(false)
    expect(canConnectWifi(locked, ["quiz-master"])).toBe(true)
  })

  it("summarizes the Wi-Fi connection status for settings and control center", () => {
    expect(
      getWifiConnectionStatus({ wifi: false, wifiNetworkId: "kyranet" })
    ).toBe("Wi-Fi is off")
    expect(getWifiConnectionStatus({ wifi: true, wifiNetworkId: null })).toBe(
      "Not connected"
    )
    expect(
      getWifiConnectionStatus({ wifi: true, wifiNetworkId: "unknown" })
    ).toBe("Not connected")
    expect(
      getWifiConnectionStatus({ wifi: true, wifiNetworkId: "kyranet" })
    ).toBe("Connected to KyraNet")
  })

  it("resolves a connected network only when Wi-Fi is on and known", () => {
    expect(
      getConnectedWifiNetworkId({ wifi: true, wifiNetworkId: "kyranet" })
    ).toBe("kyranet")
    expect(
      getConnectedWifiNetworkId({ wifi: false, wifiNetworkId: "kyranet" })
    ).toBeNull()
    expect(
      getConnectedWifiNetworkId({ wifi: true, wifiNetworkId: null })
    ).toBeNull()
    expect(
      getConnectedWifiNetworkId({ wifi: true, wifiNetworkId: "unknown" })
    ).toBeNull()

    expect(isWifiConnected({ wifi: true, wifiNetworkId: "kyranet" })).toBe(true)
    expect(isWifiConnected({ wifi: true, wifiNetworkId: null })).toBe(false)
    expect(isWifiConnected({ wifi: false, wifiNetworkId: "kyranet" })).toBe(
      false
    )
  })
})
