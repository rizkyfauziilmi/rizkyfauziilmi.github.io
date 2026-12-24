import * as React from "react"
import { ArrowLeft, ArrowRight, House, Lock, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { KSE_HOME_URL, resolveBrowserInput } from "@/lib/browser/browser"
import { useBrowserStore } from "@/store/browser"

type BrowserToolbarProps = {
  windowId: string
  tabId: string
  url: string
  canGoBack: boolean
  canGoForward: boolean
  onReload: () => void
}

type AddressFormProps = {
  windowId: string
  url: string
}

function AddressForm({ windowId, url }: AddressFormProps) {
  const [draft, setDraft] = React.useState(url)
  const navigate = useBrowserStore((state) => state.navigate)

  return (
    <form
      className="min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault()
        const target = resolveBrowserInput(draft)
        setDraft(target.url)
        navigate(windowId, target.url)
      }}
    >
      <InputGroup className="h-8 rounded-full bg-inset pl-0.5 dark:bg-inset">
        <InputGroupAddon align="inline-start" className="pl-2.5">
          <Lock aria-hidden="true" className="size-3 text-muted-foreground" />
        </InputGroupAddon>
        <InputGroupInput
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
          aria-label="Address bar"
          placeholder="Search or enter a KSE address"
          autoComplete="off"
          spellCheck={false}
          className="font-mono text-xs"
        />
      </InputGroup>
    </form>
  )
}

/** Back/forward/reload/home controls plus the address bar for one browser tab. */
export function BrowserToolbar({
  windowId,
  tabId,
  url,
  canGoBack,
  canGoForward,
  onReload,
}: BrowserToolbarProps) {
  const goBack = useBrowserStore((state) => state.goBack)
  const goForward = useBrowserStore((state) => state.goForward)
  const navigate = useBrowserStore((state) => state.navigate)

  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border/70 bg-background px-2 py-1.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        shape="circle"
        aria-label="Back"
        title="Back"
        disabled={!canGoBack}
        onClick={() => goBack(windowId)}
      >
        <ArrowLeft />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        shape="circle"
        aria-label="Forward"
        title="Forward"
        disabled={!canGoForward}
        onClick={() => goForward(windowId)}
      >
        <ArrowRight />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        shape="circle"
        aria-label="Reload"
        title="Reload"
        onClick={onReload}
      >
        <RotateCw />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        shape="circle"
        aria-label="Home"
        title="Home"
        onClick={() => navigate(windowId, KSE_HOME_URL)}
      >
        <House />
      </Button>
      <AddressForm key={`${tabId}:${url}`} windowId={windowId} url={url} />
    </div>
  )
}
