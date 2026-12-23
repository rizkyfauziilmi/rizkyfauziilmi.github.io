import * as React from "react"
import { House, ShieldOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { KseSearchForm } from "@/features/browser/components/search/kse-search-form"
import { KseLogo } from "@/features/browser/components/shared/kse-logo"
import { TrySuggestions } from "@/features/browser/components/search/try-suggestions"

type BlockedPageProps = {
  attemptedUrl: string
  onHome: () => void
  onSearch: (query: string) => void
}

export function BlockedPage({
  attemptedUrl,
  onHome,
  onSearch,
}: BlockedPageProps) {
  const [query, setQuery] = React.useState("")

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-background px-6 py-10 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
        <ShieldOff aria-hidden="true" className="size-3.5 text-rose" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
          KSE network boundary
        </span>
      </div>

      <KseLogo size="lg" className="mt-6" onHome={onHome} />
      <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
        This address isn&apos;t on KSE.
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Only pages built for KyraOS exist here. KSE never loads outside sites
        and never renders iframes.
      </p>

      {attemptedUrl ? (
        <div className="mt-5 w-full max-w-lg rounded-xl border border-border bg-inset px-4 py-3 text-left">
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Requested address
          </p>
          <p className="mt-1 font-mono text-xs break-all text-foreground/80">
            {attemptedUrl}
          </p>
        </div>
      ) : (
        <p className="mt-5 font-mono text-xs text-muted-foreground">
          No address was provided.
        </p>
      )}

      <div className="mt-5 w-full max-w-lg">
        <KseSearchForm
          value={query}
          onChange={setQuery}
          onSubmit={onSearch}
          size="compact"
        />
        <div className="mt-4 flex flex-col items-center gap-2">
          <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Try
          </span>
          <TrySuggestions onSearch={onSearch} />
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-4"
        onClick={onHome}
      >
        <House />
        Back to KSE
      </Button>
    </div>
  )
}
