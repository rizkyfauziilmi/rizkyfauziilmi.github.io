import { DOCK_APPS, type AppDefinition, type AppId } from "@/lib/window/apps"

/**
 * Default dock order: Browser first, followed by Finder and developer tools,
 * then communication, media, and library apps.
 */
export const DEFAULT_DOCK_ORDER: AppId[] = [
  "browser",
  "finder",
  "terminal",
  "code",
  "mail",
  "music",
  "library",
]

const DOCK_APPS_BY_ID = new Map(DOCK_APPS.map((app) => [app.id, app]))

function isDockAppId(value: unknown): value is AppId {
  return typeof value === "string" && DOCK_APPS_BY_ID.has(value as AppId)
}

/**
 * Returns a valid dock order: unknown or duplicate ids are dropped and any
 * dock app missing from the candidate is appended in catalog order.
 */
export function normalizeDockOrder(candidate: unknown): AppId[] {
  const source = Array.isArray(candidate) ? candidate : DEFAULT_DOCK_ORDER
  const seen = new Set<AppId>()
  const order: AppId[] = []

  for (const value of source) {
    if (!isDockAppId(value) || seen.has(value)) continue
    seen.add(value)
    order.push(value)
  }

  for (const app of DOCK_APPS) {
    if (!seen.has(app.id)) order.push(app.id)
  }

  return order
}

/**
 * Moves a dock app to a clamped index without mutating the input array.
 * Returns the same array reference when the move would not change the order.
 */
export function moveDockApp(
  order: AppId[],
  appId: AppId,
  toIndex: number
): AppId[] {
  const fromIndex = order.indexOf(appId)
  if (fromIndex === -1 || !Number.isFinite(toIndex)) return order

  const target = Math.max(0, Math.min(order.length - 1, Math.trunc(toIndex)))
  if (target === fromIndex) return order

  const next = [...order]
  next.splice(fromIndex, 1)
  next.splice(target, 0, appId)
  return next
}

/** Returns the current dock apps in the given order. */
export function getOrderedDockApps(order: unknown): AppDefinition[] {
  return normalizeDockOrder(order).map((appId) => DOCK_APPS_BY_ID.get(appId)!)
}

/** Returns whether the normalized order matches the default dock order. */
export function isDefaultDockOrder(order: unknown): boolean {
  const normalized = normalizeDockOrder(order)
  const defaultOrder = normalizeDockOrder(DEFAULT_DOCK_ORDER)
  return normalized.every((appId, index) => appId === defaultOrder[index])
}
