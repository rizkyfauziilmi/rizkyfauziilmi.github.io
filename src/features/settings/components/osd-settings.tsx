import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Switch } from "@/components/ui/switch"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { SettingsSection } from "@/features/settings/components/settings-section"
import type { OsdEventKey } from "@/lib/system/osd"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

type OsdEventOption = {
  key: OsdEventKey
  label: string
  description: string
  musicOnly?: boolean
}

const OSD_GROUPS: Array<{ title: string; events: OsdEventOption[] }> = [
  {
    title: "Sound & display",
    events: [
      {
        key: "volume",
        label: "System volume",
        description: "Shows when system volume changes.",
      },
      {
        key: "musicVolume",
        label: "Music player volume",
        description: "Shows when Music player volume changes.",
        musicOnly: true,
      },
      {
        key: "brightness",
        label: "Brightness",
        description: "Shows when screen brightness changes.",
      },
      {
        key: "media",
        label: "Now Playing",
        description: "Shows when a new track starts playing.",
      },
    ],
  },
  {
    title: "Connectivity",
    events: [
      {
        key: "wifi",
        label: "Wi-Fi",
        description: "Connection and network changes.",
      },
      {
        key: "bluetooth",
        label: "Bluetooth",
        description: "Shows when Bluetooth turns on or off.",
      },
      {
        key: "airplane",
        label: "Airplane mode",
        description: "Shows when airplane mode turns on or off.",
      },
    ],
  },
  {
    title: "System & appearance",
    events: [
      {
        key: "nightLight",
        label: "Night light",
        description: "Shows when night light turns on or off.",
      },
      {
        key: "caffeine",
        label: "Caffeine",
        description: "Shows when caffeine turns on or off.",
      },
      {
        key: "theme",
        label: "Dark mode",
        description: "When switching between light and dark.",
      },
      {
        key: "fingerprint",
        label: "Fingerprint",
        description: "Fingerprint enrollment changes.",
      },
    ],
  },
]

/** Global on-screen display master switch and per-event visibility rows. */
export function OsdSettings() {
  const musicActive = useMusicStore((state) => state.active)
  const osdEnabled = useSettingsStore((state) => state.osdEnabled)
  const osdEvents = useSettingsStore((state) => state.osdEvents)
  const setOsdEnabled = useSettingsStore((state) => state.setOsdEnabled)
  const setOsdEventEnabled = useSettingsStore(
    (state) => state.setOsdEventEnabled
  )

  return (
    <SettingsSection
      id="osd"
      title="On-screen display"
      description="Choose which brief overlays appear at the top of the desktop."
    >
      <Item variant="muted" size="sm">
        <ItemContent className="min-w-0">
          <ItemTitle>Show on-screen display</ItemTitle>
          <ItemDescription>
            Brief overlays for selected system changes and media.
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Switch
            checked={osdEnabled}
            onCheckedChange={setOsdEnabled}
            aria-label="Show on-screen display"
          />
        </ItemActions>
      </Item>

      <Accordion multiple defaultValue={OSD_GROUPS.map((group) => group.title)}>
        {OSD_GROUPS.map((group) => (
          <AccordionItem key={group.title} value={group.title}>
            <AccordionTrigger className="text-xs font-medium text-muted-foreground">
              {group.title}
            </AccordionTrigger>
            <AccordionContent>
              <ItemGroup className="gap-2">
                {group.events
                  .filter((event) => !event.musicOnly || musicActive)
                  .map((event) => (
                    <Item key={event.key} variant="muted" size="sm">
                      <ItemContent className="min-w-0">
                        <ItemTitle>{event.label}</ItemTitle>
                        <ItemDescription>{event.description}</ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Switch
                          checked={osdEvents[event.key]}
                          disabled={!osdEnabled}
                          onCheckedChange={(checked) =>
                            setOsdEventEnabled(event.key, checked)
                          }
                          aria-label={event.label}
                        />
                      </ItemActions>
                    </Item>
                  ))}
              </ItemGroup>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </SettingsSection>
  )
}
