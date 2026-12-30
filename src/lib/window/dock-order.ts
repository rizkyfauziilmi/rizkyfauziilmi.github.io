import {
  APPS,
  isAppPinnable,
  type AppDefinition,
  type AppId,
} from "@/lib/window/apps"

/**
 * Default pinned dock order: Browser first, followed by Finder and developer
 * tools, then Mail. Music, Library, and Settings start unpinned.
 */
export const DEFAULT_DOCK_ORDER: AppId[] = [
  "browser",
  "finder",
  "terminal",
  "code",
  "mail",
]

/**
 * Default order for apps that start unpinned. They are stored even while not
 * running so opening and closing them keeps their relative order.
 */
export const DEFAULT_UNPINNED_DOCK_ORDER: AppId[] = APPS.filter(
  (app) => !app.pinToDock
).map((app) => app.id)

const APPS_BY_ID = new Map(APPS.map((app) => [app.id, app]))

function isAppId(value: unknown): value is AppId {
  return typeof value === "string" && APPS_BY_ID.has(value as AppId)
}

/**
 * Returns a valid pinned order: unknown or duplicate ids are dropped. Missing
 * apps are not added back so apps can stay unpinned across reloads.
 */
export function normalizeDockOrder(candidate: unknown): AppId[] {
  const source = Array.isArray(candidate) ? candidate : DEFAULT_DOCK_ORDER
  const seen = new Set<AppId>()
  const order: AppId[] = []

  for (const value of source) {
    if (!isAppId(value) || seen.has(value) || !isAppPinnable(value)) continue
    seen.add(value)
    order.push(value)
  }

  return order
}

/**
 * Returns a complete, valid unpinned order for the given pinned order. Known
 * unpinned ids keep their relative order, pinned ids are excluded, and every
 * remaining catalog app is appended in catalog order so the two lists always
 * partition the catalog.
 */
export function normalizeUnpinnedDockOrder(
  candidate: unknown,
  pinnedOrder: unknown
): AppId[] {
  const pinned = normalizeDockOrder(pinnedOrder)
  const seen = new Set<AppId>(pinned)
  const source = Array.isArray(candidate)
    ? candidate
    : DEFAULT_UNPINNED_DOCK_ORDER
  const unpinned: AppId[] = []

  for (const value of source) {
    if (!isAppId(value) || seen.has(value)) continue
    seen.add(value)
    unpinned.push(value)
  }

  for (const app of APPS) {
    if (seen.has(app.id)) continue
    seen.add(app.id)
    unpinned.push(app.id)
  }

  return unpinned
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

/** Returns app definitions for the given app ids in order. */
export function getOrderedDockApps(order: unknown): AppDefinition[] {
  return normalizeDockOrder(order).map((appId) => APPS_BY_ID.get(appId)!)
}

/** Returns whether the normalized order matches the default pinned order. */
export function isDefaultDockOrder(order: unknown): boolean {
  const normalized = normalizeDockOrder(order)
  const defaultOrder = normalizeDockOrder(DEFAULT_DOCK_ORDER)
  return (
    normalized.length === defaultOrder.length &&
    normalized.every((appId, index) => appId === defaultOrder[index])
  )
}

/** Returns whether both pinned and unpinned orders match their defaults. */
export function isDefaultDockLayout(
  order: unknown,
  unpinnedOrder: unknown
): boolean {
  const pinned = normalizeDockOrder(order)
  const unpinned = normalizeUnpinnedDockOrder(unpinnedOrder, pinned)
  return (
    isDefaultDockOrder(pinned) &&
    unpinned.length === DEFAULT_UNPINNED_DOCK_ORDER.length &&
    unpinned.every(
      (appId, index) => appId === DEFAULT_UNPINNED_DOCK_ORDER[index]
    )
  )
}
