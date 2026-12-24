import * as React from "react"
import {
  FileQuestion,
  Gamepad2,
  House,
  ShieldOff,
  WifiOff,
  type LucideIcon,
} from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent } from "@/components/ui/item"
import { SnakeGame } from "@/features/browser/components/pages/snake-game"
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

/**
 * Browser error screen for blocked/not-found/offline pages.
 * Only the offline variant exposes the collapsible Snake game.
 */
export function ErrorPage(props: ErrorPageProps) {
  const [query, setQuery] = React.useState("")
  const [gameOpen, setGameOpen] = React.useState(false)
  const reduceMotion = useReducedMotion()
  const content = ERROR_PAGE_CONTENT[props.kind]
  const Icon = content.icon
  const attemptedUrl = props.kind === "offline" ? null : props.attemptedUrl
  const detailValue = attemptedUrl === null ? content.fixedDetail : attemptedUrl

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-background px-6 py-10 text-center">
      <Badge
        variant="outline"
        className="h-auto gap-2 rounded-full bg-card px-3 py-1.5 [&>svg]:size-3.5!"
      >
        <Icon aria-hidden="true" className="text-rose" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
          {content.badge}
        </span>
      </Badge>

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

      <Item
        variant="outline"
        className="mt-5 w-full max-w-lg rounded-xl bg-inset px-4 py-3 text-left"
      >
        <ItemContent>
          {detailValue ? (
            <>
              <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                {content.detailLabel}
              </p>
              <p className={content.detailClassName}>{detailValue}</p>
              {content.errorCode ? (
                <p className="mt-2 font-mono text-[11px] text-rose">
                  {content.errorCode}
                </p>
              ) : null}
            </>
          ) : (
            <p className="font-mono text-xs text-muted-foreground">
              {content.emptyDetail}
            </p>
          )}
        </ItemContent>
        {props.kind === "offline" ? (
          <ItemActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={gameOpen}
              aria-controls="offline-snake-game"
              onClick={() => setGameOpen((open) => !open)}
            >
              <Gamepad2 />
              {gameOpen ? "Hide Snake" : "Feeling bored?"}
            </Button>
          </ItemActions>
        ) : null}
      </Item>

      {props.kind === "offline" ? (
        <AnimatePresence initial={false}>
          {gameOpen ? (
            <motion.div
              id="offline-snake-game"
              className="w-full max-w-lg overflow-hidden"
              initial={reduceMotion ? false : { opacity: 0, height: 0, y: -8 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={
                reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -8 }
              }
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.25, ease: "easeOut" }
              }
            >
              <SnakeGame />
            </motion.div>
          ) : null}
        </AnimatePresence>
      ) : (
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
      )}
    </div>
  )
}
