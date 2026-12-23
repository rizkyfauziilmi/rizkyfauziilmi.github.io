import * as React from "react"
import {
  FileQuestion,
  House,
  ShieldOff,
  WifiOff,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { KseSearchForm } from "@/features/browser/components/search/kse-search-form"
import { KseLogo } from "@/features/browser/components/shared/kse-logo"
import { TrySuggestions } from "@/features/browser/components/search/try-suggestions"

type ErrorPageKind = "not-found" | "blocked" | "offline"

type ErrorPageContent = {
  icon: LucideIcon
  badge: string
  title: string
  description: string
  detailLabel: string
  detailClassName: string
  fixedDetail?: string
  emptyDetail?: string
  errorCode?: string
}

const ERROR_PAGE_CONTENT: Record<ErrorPageKind, ErrorPageContent> = {
  "not-found": {
    icon: FileQuestion,
    badge: "KSE error 404",
    title: "Page not found.",
    description:
      "No page exists at this address on KSE. Check the address or search for a project.",
    detailLabel: "Requested address",
    detailClassName: "mt-1 font-mono text-xs break-all text-foreground/80",
    emptyDetail: "No address was provided.",
  },
  blocked: {
    icon: ShieldOff,
    badge: "KSE network boundary",
    title: "This address isn't on KSE.",
    description:
      "Only pages built for KyraOS exist here. KSE never loads outside sites and never renders iframes.",
    detailLabel: "Requested address",
    detailClassName: "mt-1 font-mono text-xs break-all text-foreground/80",
    emptyDetail: "No address was provided.",
  },
  offline: {
    icon: WifiOff,
    badge: "KSE network offline",
    title: "No internet connection.",
    description:
      "Wi-Fi is turned off or no network is connected. Open Control Center, connect to a network, then reload or open a new URL.",
    detailLabel: "Connection",
    detailClassName: "mt-1 text-sm font-medium",
    fixedDetail: "No network connected",
    errorCode: "ERR_INTERNET_DISCONNECTED",
  },
}

type ErrorPageProps =
  | {
      kind: "blocked" | "not-found"
      attemptedUrl: string
      onHome: () => void
      onSearch: (query: string) => void
    }
  | { kind: "offline" }

export function ErrorPage(props: ErrorPageProps) {
  const [query, setQuery] = React.useState("")
  const content = ERROR_PAGE_CONTENT[props.kind]
  const Icon = content.icon
  const attemptedUrl = props.kind === "offline" ? null : props.attemptedUrl
  const detailValue = attemptedUrl === null ? content.fixedDetail : attemptedUrl

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-background px-6 py-10 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
        <Icon aria-hidden="true" className="size-3.5 text-rose" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
          {content.badge}
        </span>
      </div>

      <KseLogo
        size="lg"
        className="mt-6"
        onHome={props.kind === "offline" ? undefined : props.onHome}
      />
      <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
        {content.title}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {content.description}
      </p>

      {detailValue ? (
        <div className="mt-5 w-full max-w-lg rounded-xl border border-border bg-inset px-4 py-3 text-left">
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            {content.detailLabel}
          </p>
          <p className={content.detailClassName}>{detailValue}</p>
          {content.errorCode ? (
            <p className="mt-2 font-mono text-[11px] text-rose">
              {content.errorCode}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-5 font-mono text-xs text-muted-foreground">
          {content.emptyDetail}
        </p>
      )}

      {props.kind !== "offline" ? (
        <>
          <div className="mt-5 w-full max-w-lg">
            <KseSearchForm
              value={query}
              onChange={setQuery}
              onSubmit={props.onSearch}
              size="compact"
            />
            <div className="mt-4 flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                Try
              </span>
              <TrySuggestions onSearch={props.onSearch} />
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-4"
            onClick={props.onHome}
          >
            <House />
            Back to KSE
          </Button>
        </>
      ) : null}
    </div>
  )
}
