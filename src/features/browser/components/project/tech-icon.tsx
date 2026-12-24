import type { ComponentType, SVGProps } from "react"
import {
  BetterAuthDark,
  BetterAuthLight,
  Docker,
  DrizzleORMDark,
  DrizzleORMLight,
  FastAPI,
  GitHubDark,
  GitHubLight,
  MotionDark,
  MotionLight,
  NestJS,
  Nextjs,
  Playwright,
  PostgreSQL,
  PrismaDark,
  PrismaLight,
  Python,
  ReactDark,
  ReactLight,
  Redis,
  RustDark,
  RustLight,
  ShadcnUiDark,
  ShadcnUiLight,
  TailwindCSS,
  Tauri,
  TensorFlowDark,
  TensorFlowLight,
  TRPC,
  TypeScript,
  Vite,
} from "@ridemountainpig/svgl-react"
import { Boxes, BrainCircuit, Cloud, Puzzle, Terminal } from "lucide-react"

import { cn } from "@/lib/utils"

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

type IconSpec =
  | { kind: "single"; Icon: IconComponent }
  | { kind: "themed"; Light: IconComponent; Dark: IconComponent }

const ICON_SIZE = "size-3.5 shrink-0"

function single(Icon: IconComponent): IconSpec {
  return { kind: "single", Icon }
}

function themed(Light: IconComponent, Dark: IconComponent): IconSpec {
  return { kind: "themed", Light, Dark }
}

/** Matches a stack label to a brand icon, defaulting to a generic cubes icon. */
function resolveTechIcon(name: string): IconSpec {
  const normalized = name.toLowerCase()

  if (normalized.includes("tauri")) return single(Tauri)
  if (normalized.includes("react")) return themed(ReactLight, ReactDark)
  if (normalized.includes("typescript")) return single(TypeScript)
  if (normalized.includes("rust")) return themed(RustLight, RustDark)
  if (normalized.includes("tailwind")) return single(TailwindCSS)
  if (normalized.includes("next.js") || normalized.includes("nextjs")) {
    return single(Nextjs)
  }
  if (normalized.includes("postgresql")) return single(PostgreSQL)
  if (normalized.includes("drizzle")) {
    return themed(DrizzleORMLight, DrizzleORMDark)
  }
  if (normalized.includes("minio") || normalized.includes("s3")) {
    return single(Cloud)
  }
  if (normalized.includes("redis")) return single(Redis)
  if (normalized.includes("docker")) return single(Docker)
  if (normalized.includes("python")) return single(Python)
  if (normalized.includes("fastapi")) return single(FastAPI)
  if (normalized.includes("tensorflow")) {
    return themed(TensorFlowLight, TensorFlowDark)
  }
  if (normalized.includes("scikit")) return single(BrainCircuit)
  if (normalized.includes("playwright")) return single(Playwright)
  if (normalized.includes("wxt")) return single(Puzzle)
  if (normalized.includes("trpc")) return single(TRPC)
  if (normalized.includes("prisma")) return themed(PrismaLight, PrismaDark)
  if (normalized.includes("better auth")) {
    return themed(BetterAuthLight, BetterAuthDark)
  }
  if (normalized.includes("nestjs")) return single(NestJS)
  if (normalized.includes("vite")) return single(Vite)
  if (normalized.includes("shadcn")) {
    return themed(ShadcnUiLight, ShadcnUiDark)
  }
  if (normalized.includes("zustand")) return single(Boxes)
  if (normalized.includes("motion")) return themed(MotionLight, MotionDark)
  if (normalized.includes("xterm")) return single(Terminal)

  return single(Boxes)
}

function renderIcon(spec: IconSpec, className?: string) {
  if (spec.kind === "themed") {
    return (
      <>
        <spec.Light
          aria-hidden="true"
          className={cn(ICON_SIZE, "dark:hidden", className)}
        />
        <spec.Dark
          aria-hidden="true"
          className={cn(ICON_SIZE, "hidden dark:block", className)}
        />
      </>
    )
  }

  return <spec.Icon aria-hidden="true" className={cn(ICON_SIZE, className)} />
}

type TechIconProps = {
  name: string
  className?: string
}

/** Renders the brand icon for a technology name, swapping light/dark variants when needed. */
export function TechIcon({ name, className }: TechIconProps) {
  return renderIcon(resolveTechIcon(name), className)
}

/** Theme-aware GitHub mark. */
export function GitHubIcon({ className }: { className?: string }) {
  return (
    <>
      <GitHubLight
        aria-hidden="true"
        className={cn("size-4 shrink-0 dark:hidden", className)}
      />
      <GitHubDark
        aria-hidden="true"
        className={cn("hidden size-4 shrink-0 dark:block", className)}
      />
    </>
  )
}
