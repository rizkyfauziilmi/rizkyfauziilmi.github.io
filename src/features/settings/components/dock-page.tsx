import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SettingsSection } from "@/features/settings/components/settings-section"
import {
  DOCK_ICON_SIZES,
  DEFAULT_DOCK_PREFERENCES,
  type DockIconSize,
} from "@/lib/window/dock-preferences"
import { useDockStore } from "@/store/dock"

const ICON_SIZE_LABELS: Record<DockIconSize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
}

function DockBehaviorSettings() {
  const autoHide = useDockStore((state) => state.autoHide)
  const magnification = useDockStore((state) => state.magnification)
  const setAutoHide = useDockStore((state) => state.setAutoHide)
  const setMagnification = useDockStore((state) => state.setMagnification)

  return (
    <>
      <SettingsSection
        id="dock-auto-hide"
        title="Auto-hide"
        description="Hide the dock when a window covers it. When off, windows stay above the dock and never overlap it."
        action={
          <Switch
            checked={autoHide}
            onCheckedChange={setAutoHide}
            aria-label="Auto-hide"
          />
        }
      >
        <p className="text-xs text-muted-foreground">
          When disabled, the dock reserves space at the bottom of the desktop.
        </p>
      </SettingsSection>

      <SettingsSection
        id="dock-magnification"
        title="Magnification"
        description="Enlarge nearby dock icons as the pointer approaches."
        action={
          <Switch
            checked={magnification}
            onCheckedChange={setMagnification}
            aria-label="Magnification"
          />
        }
      >
        <p className="text-xs text-muted-foreground">
          When disabled, dock icons keep their configured size.
        </p>
      </SettingsSection>
    </>
  )
}

function DockIconSizeSettings() {
  const iconSize = useDockStore((state) => state.iconSize)
  const setIconSize = useDockStore((state) => state.setIconSize)

  return (
    <SettingsSection
      id="dock-icon-size"
      title="Icon size"
      description="Choose the base size of dock icons."
    >
      <ToggleGroup
        aria-labelledby="dock-icon-size-heading"
        value={[iconSize]}
        onValueChange={(values) => {
          const next = values[0] as DockIconSize | undefined
          if (next && next !== iconSize) setIconSize(next)
        }}
        className="flex-wrap gap-1.5"
      >
        {DOCK_ICON_SIZES.map((size) => (
          <ToggleGroupItem
            key={size}
            value={size}
            variant="outline"
            size="sm"
            aria-label={ICON_SIZE_LABELS[size]}
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            {ICON_SIZE_LABELS[size]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </SettingsSection>
  )
}

function DockResetSettings() {
  const autoHide = useDockStore((state) => state.autoHide)
  const magnification = useDockStore((state) => state.magnification)
  const iconSize = useDockStore((state) => state.iconSize)
  const resetPreferences = useDockStore((state) => state.resetPreferences)
  const isDefault =
    autoHide === DEFAULT_DOCK_PREFERENCES.autoHide &&
    magnification === DEFAULT_DOCK_PREFERENCES.magnification &&
    iconSize === DEFAULT_DOCK_PREFERENCES.iconSize

  return (
    <SettingsSection
      id="dock-reset"
      title="Reset"
      description="Restore dock behavior and icon size defaults without changing app order."
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        disabled={isDefault}
        onClick={resetPreferences}
      >
        Reset dock preferences
      </Button>
    </SettingsSection>
  )
}

/** Dock visibility, magnification, icon size, and preference reset settings. */
export function DockPage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">Dock</h1>
          <p className="text-sm text-muted-foreground">
            Customize dock visibility, magnification, and icon size.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <DockBehaviorSettings />
          <DockIconSizeSettings />
          <DockResetSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
