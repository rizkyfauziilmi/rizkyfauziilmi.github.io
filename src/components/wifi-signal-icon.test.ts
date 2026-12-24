import { Wifi, WifiHigh, WifiLow } from "lucide-react"
import { describe, expect, it } from "vitest"

import { getWifiSignalIcon } from "@/components/wifi-signal-icon"

describe("getWifiSignalIcon", () => {
  it("maps signal strength to wifi icons", () => {
    expect(getWifiSignalIcon(1)).toBe(WifiLow)
    expect(getWifiSignalIcon(2)).toBe(WifiHigh)
    expect(getWifiSignalIcon(3)).toBe(Wifi)
    expect(getWifiSignalIcon(undefined)).toBe(Wifi)
  })
})
