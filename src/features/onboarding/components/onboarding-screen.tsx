import * as React from "react"
import { CircleAlert } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { OnboardingDateTimeStep } from "@/features/onboarding/components/onboarding-date-time-step"
import { OnboardingPasswordStep } from "@/features/onboarding/components/onboarding-password-step"
import { OnboardingThemeStep } from "@/features/onboarding/components/onboarding-theme-step"
import { OnboardingWifiStep } from "@/features/onboarding/components/onboarding-wifi-step"
import { useAutoTheme } from "@/hooks/use-auto-theme"
import { useWallpaperUrl } from "@/hooks/use-wallpaper-url"
import { formatClockTime } from "@/lib/common/date"
import type { ClockMode, TimeFormat } from "@/lib/system/os-clock"
import { resolveWallpaperId } from "@/lib/wallpapers/catalog"
import { getWallpaperFitStyle } from "@/lib/wallpapers/fit"
import { useAuthStore } from "@/store/auth"
import { getClockNow, useClockStore } from "@/store/clock"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"
import { useWallpapersStore } from "@/store/wallpapers"

type OnboardingStep = "password" | "theme" | "date-time" | "wifi"

const STEP_CONTENT: Record<
  OnboardingStep,
  { title: string; description: string }
> = {
  password: {
    title: "Create your password",
    description: "Set a password to unlock this desktop.",
  },
  theme: {
    title: "Choose your theme",
    description: "Pick a light or dark look, or let it switch automatically.",
  },
  "date-time": {
    title: "Date & time",
    description: "Choose date and time formats and how the desktop keeps time.",
  },
  wifi: {
    title: "Connect to Wi-Fi",
    description: "Join a network now or skip to use the desktop offline.",
  },
}

const STEP_ORDER: OnboardingStep[] = ["password", "theme", "date-time", "wifi"]

function errorMessage(caught: unknown) {
  return caught instanceof Error && caught.message
    ? caught.message
    : "Could not finish setup. Try again."
}

/**
 * First-visit onboarding over the active wallpaper: creates the password,
 * selects a theme, configures date and time, optionally connects Wi-Fi, then
 * unlocks the desktop.
 */
export function OnboardingScreen() {
  const {
    theme,
    resolvedTheme,
    setTheme,
    autoTheme,
    locating,
    locationError,
    selectTheme,
    setAutoTheme,
  } = useAutoTheme()
  const selectedId = useWallpapersStore((state) => state.selectedId)
  const wallpapers = useWallpapersStore((state) => state.wallpapers)
  const fit = useWallpapersStore((state) => state.fit)
  const activeWallpaperId = resolveWallpaperId(
    selectedId,
    wallpapers,
    resolvedTheme
  )
  const { url: wallpaperUrl } = useWallpaperUrl(activeWallpaperId)
  const [step, setStep] = React.useState<OnboardingStep>("password")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [timeFormat, setTimeFormat] = React.useState<TimeFormat>(
    () => useClockStore.getState().timeFormat
  )
  const [showSeconds, setShowSeconds] = React.useState(
    () => useClockStore.getState().showSeconds
  )
  const [dateFormat, setDateFormat] = React.useState(
    () => useClockStore.getState().dateFormat
  )
  const [timeSource, setTimeSource] = React.useState<ClockMode>(
    () => useClockStore.getState().clockMode
  )
  const [manualDate, setManualDate] = React.useState(
    () => new Date(getClockNow())
  )
  const [manualTime, setManualTime] = React.useState(() =>
    formatClockTime(new Date(getClockNow()), "24h")
  )
  const [finishing, setFinishing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const mountedRef = React.useRef(true)
  const pendingRef = React.useRef(false)

  React.useEffect(() => {
    mountedRef.current = true
    // Start with no active connection so Wi-Fi comes only from this flow.
    useSettingsStore.getState().turnOffWifi()
    return () => {
      mountedRef.current = false
    }
  }, [])

  const applyDateTimeDraft = (manualTarget: Date | null) => {
    const applied = useClockStore.getState().applyClockPreferences({
      timeFormat,
      showSeconds,
      dateFormat,
      clockMode: timeSource,
      manualTarget: manualTarget ?? undefined,
    })
    if (!applied) return false
    setError(null)
    setStep("wifi")
    return true
  }

  const finishSetup = async (skipWifi: boolean) => {
    if (pendingRef.current) return
    pendingRef.current = true
    setFinishing(true)
    setError(null)

    try {
      const settings = useSettingsStore.getState()
      if (skipWifi || settings.wifiNetworkId === null) {
        settings.turnOffWifi()
      }
      if (theme !== "sunrise-to-sunset") setTheme(resolvedTheme)

      const auth = useAuthStore.getState()
      if (auth.passwordHash === null) {
        await auth.setInitialPassword(password)
      }
      await useSessionStore.getState().unlock({ method: "password", password })
      useAuthStore.getState().completeOnboarding()
    } catch (caught: unknown) {
      pendingRef.current = false
      if (!mountedRef.current) return
      setFinishing(false)
      setError(errorMessage(caught))
    }
  }

  const content = STEP_CONTENT[step]
  const stepIndex = STEP_ORDER.indexOf(step)

  return (
    <div
      className="relative flex h-svh w-full items-center justify-center overflow-hidden bg-background bg-[image:var(--wallpaper)] p-4 text-foreground"
      style={{
        ...getWallpaperFitStyle(fit),
        ...(wallpaperUrl ? { backgroundImage: `url("${wallpaperUrl}")` } : {}),
      }}
    >
      <Card className="relative z-10 w-full max-w-md border border-border/60 bg-background/85 shadow-2xl backdrop-blur-xl">
        <CardHeader className="gap-1">
          <CardDescription>
            Step {stepIndex + 1} of {STEP_ORDER.length}
          </CardDescription>
          <CardTitle>
            <h1 className="cn-font-heading text-lg font-semibold">
              {content.title}
            </h1>
          </CardTitle>
          <CardDescription>{content.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {step === "password" ? (
            <OnboardingPasswordStep
              password={password}
              confirmPassword={confirmPassword}
              onPasswordChange={(value) => {
                setPassword(value)
                setError(null)
              }}
              onConfirmPasswordChange={(value) => {
                setConfirmPassword(value)
                setError(null)
              }}
              onNext={() => {
                setError(null)
                setStep("theme")
              }}
            />
          ) : null}
          {step === "theme" ? (
            <OnboardingThemeStep
              activeTheme={resolvedTheme}
              autoTheme={autoTheme}
              locating={locating}
              locationError={locationError}
              onSelectTheme={selectTheme}
              onAutoThemeChange={(enabled) => {
                void setAutoTheme(enabled)
              }}
              onBack={() => {
                setError(null)
                setStep("password")
              }}
              onNext={() => {
                setError(null)
                setStep("date-time")
              }}
            />
          ) : null}
          {step === "date-time" ? (
            <OnboardingDateTimeStep
              timeFormat={timeFormat}
              showSeconds={showSeconds}
              dateFormat={dateFormat}
              source={timeSource}
              date={manualDate}
              time={manualTime}
              onTimeFormatChange={setTimeFormat}
              onShowSecondsChange={setShowSeconds}
              onDateFormatChange={setDateFormat}
              onSourceChange={setTimeSource}
              onDateChange={setManualDate}
              onTimeChange={setManualTime}
              onBack={() => {
                setError(null)
                setStep("theme")
              }}
              onNext={applyDateTimeDraft}
            />
          ) : null}
          {step === "wifi" ? (
            <OnboardingWifiStep
              finishing={finishing}
              onBack={() => {
                setError(null)
                setStep("date-time")
              }}
              onSkip={() => void finishSetup(true)}
              onFinish={() => void finishSetup(false)}
            />
          ) : null}

          {error ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>Setup failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
