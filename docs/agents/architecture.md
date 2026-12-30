# Architecture

Read this before changing stores, persistence, window/session lifecycle, auth verification, Wi-Fi/offline behavior, crash isolation, or cross-app data flow.

## Layers & Ownership

- `src/lib` is framework-free domain logic: pure helpers, validators, serializers, constants, and domain math. It must not import React, Lucide icons, UI components, hooks, stores, features, or layouts.
- `src/store` contains Zustand stores and persistence. Keep dependencies between stores acyclic.
- `src/features/<feature>` owns feature UI, hooks, and local `lib/` helpers. Features must not import another feature.
- Shared code lives at the root: `src/components` (shared UI), `src/hooks`, `src/lib`, `src/store`. Cross-feature UI is coordinated from `src/layouts` through transient store state (for example `SessionActionsHost`), not by importing one feature into another.
- `src/layouts` composes features; `src/App.tsx` composes layouts, shared components, and shared hooks only.

## External Requests

- All network requests go through `src/lib/http/fetch.ts` (`fetchText`/`fetchJson`), a shared `ky` instance configured with a default timeout and retries disabled, which raises typed `FetchError` kinds for HTTP, network, timeout, abort, and parse failures. Features and domain libs must not import `ky` or call `fetch()` directly; add request conventions to the shared helper instead.
- Game Library renders its bundled static Steam catalog and built-in arcade mini games without runtime network requests; remote artwork (hero, capsule, cover, logo) is optional and falls back locally.
- GitHub domain requests live in `src/lib/github` (release notes use the public Releases API without a token). Treat external payloads as untrusted: validate with Zod in the lib layer, keep caches in memory only, and render returned Markdown through `MarkdownPreview` for sanitization. Do not persist third-party responses in localStorage.

## Per-Window State

- Every app window receives `windowId` from `renderAppContent` / `AppWindow`. Persisted per-window view state lives in the owning store as `sessions: Record<windowId, Session>`.
- Store actions for per-window state take `windowId` as their first argument. `windows.ts` creates sessions with `ensureSession(windowId)` on open and removes them with `removeSessions(windowIds)` on `closeWindow`, `closeAllWindows`, `quitApp`, and `resetWindows`. Apps must ensure their session idempotently on mount so restored windows and first renders work.
- Use component-local state for ephemeral per-window UI that need not survive unmount (for example Mail folder, query, selection, and compact pane). Use shared persisted stores only for deliberately cross-window data (Mail read/starred/trashed IDs, Wallpapers, global Music state). Mail mailbox ids are normalized on rehydration (version 1), dropping invalid, unknown, and duplicate entries while falling back to seed lists for corrupt fields.
- Browser, Code, Terminal, Finder, Library, and Viewer persist per-window sessions. Browser, Code, Finder, Library, and Viewer persist versioned sessions and normalize malformed session fields or tabs during migrate/merge, dropping invalid sessions; Code version 1 forces active `README.md`, Finder validates its location, history, and selection against the read-only filesystem (falling back to home), while Viewer resolves its stored path against the read-only filesystem and falls back to an unavailable state when the file is missing or invalid. `windows.openFileWindow(path)` opens a multiple-instance Viewer window titled with the file name and seeds its session; Finder and Viewer sessions are removed on close/quit/reset. Multi-window independence and session cleanup must be covered by tests.

## Persistence & Reset

- Zustand stores use `persist` with `localStorage` (and a memory fallback in tests). Exclude transient fields from persistence. Fresh sessions start locked; `shutdown` persists as `lock`. Terminal keystroke writes are coalesced and flushed on command submit, session/TUI lifecycle changes, and page hide.
- `store/storage.ts` provides the shared JSON storage adapter plus `suspendPersistence` / `resumePersistence`. Site reset suspends persistence and wallpaper OPFS operations, drains pending writes/deletes, clears all OPFS root entries, then clears `localStorage` / `sessionStorage`, and reloads. OPFS failure aborts before browser storage is cleared; any failure resumes persistence/OPFS operations and shows an error instead of reloading.
- Window layout state (`windows` at version 1) is normalized on migration and merge: malformed or unknown-app window entries are dropped, geometry and bounds are validated/clamped, and focus/z-order are rebuilt.
- Device preferences persist independently of window sessions: pinned and unpinned dock orders plus dock behavior/appearance preferences (`autoHide`, `magnification`, `iconSize`) live under `dock`; orders are normalized as a partition of the full app catalog on rehydration, and preferences are normalized field by field. Persisted version 0 orders migrate by unpinning non-default apps, version 1 orders gain an unpinned order derived from the catalog, and version 2 data gains default dock preferences. Site reset clears it with the remaining `localStorage` stores; lock/logout/shutdown keep it. Settings preferences live under `settings` at version 2; version 0 data migrates `nightLightLocation` to the shared `solarLocation` used by both Night Light and automatic theme, and version 2 adds Pocket Arcade display mode (`fullscreen` default or `windowed`) and animations (on by default) preferences. Settings fields are normalized on rehydration, with invalid values falling back to defaults.
- Global OS clock preferences (12/24-hour time format, show-seconds boolean, date-fns date pattern, plus automatic/manual mode and constant offset) persist under `clock` at version 3 with normalization on rehydration (version 1 data gains the default date format, and version 1–2 data hides seconds by default), independently of window sessions. Custom date patterns are validated with date-fns before storage and normalized back to the default when invalid; non-boolean seconds values normalize to the default. Batched clock preference updates can omit date format or seconds to retain their active values. Manual mode resolves as browser time plus the stored offset so the simulated clock keeps advancing; `useClockNow`/`useRealNow` share one real-time ticker, and real elapsed-time consumers must not apply the manual offset. Site reset clears it with the remaining `localStorage` stores; lock/logout/shutdown keep it.
- Dock auto-hide changes the desktop layout contract: the dock is a fixed overlay when auto-hide is on and an in-flow flex child when off, so the window layer's measured bounds exclude the visible dock. Window geometry must stay contained above those bounds whenever auto-hide is off; the store enforces this on moves, resizes, restores, and bounds changes rather than relying on UI constraints alone.
- Wallpaper uploads and deletions keep store metadata in sync with OPFS: failed writes abort the OPFS writable handle before rethrowing and leave metadata untouched; deletes ignore already-missing files; built-ins cannot be deleted. Persisted wallpaper metadata is validated on rehydration, dropping malformed, built-in-id, and duplicate entries.
- `useWallpaperUrl` loads user files as object URLs and revokes them on change/unmount; clear stale assets so revoked URLs are never reused.

## Auth & Security Invariants

- Persist only the SHA-256 password hash and onboarding flag (`auth`), and only the base64url WebAuthn credential ID plus enabled flag for fingerprint unlock. Never store plaintext passwords, biometrics, private keys, or raw unlock answers. Unlocked-Wi-Fi state stores only network IDs.
- Protected actions verify internally so callers cannot bypass them: `useSessionStore.unlock(proof, signal?)`, `useSiteReset.resetSite(proof, signal?)`, password changes, and `useSettingsStore.connectWifi(id, password?)`. Abort signals cancel commit only if aborted before verification settles; UI must not reimplement proof checks.
- `AuthProof` is password or fingerprint. Fingerprint is an alternative for unlock/reset; password changes always require the old password.
- Fingerprint enrollment/verification uses a WebAuthn platform authenticator with `userVerification: "required"`, validates clientData challenge/origin/type and credential ID, and requires a secure context. The lock screen shows fingerprint only when enabled, a credential is stored, and `useFingerprintSupport` reports support; never auto-prompt on mount.
- Render declarative local React views only: no `<iframe>`, external page embeds, or raw anchors in rendered content. The Viewer's PDF renderer uses pdf.js to draw a `pdf` node onto local canvases only when the node content is an `asset` from the static `public/` manifest with a same-origin `/...` URL, fetching bytes through the shared HTTP helper; never load external, arbitrary, or user-supplied URLs. `MarkdownPreview` sanitizes with `rehype-sanitize`; route links through `onNavigate` when supplied.

## Wi-Fi Gating & Offline Modes

- `APPS` declares `needWifi`. Gated apps (`browser`, `library`, `games`, `music`) render their own offline view through the shared `WifiGate` backed by `useWifiConnected` (`isWifiConnected` requires Wi-Fi on plus a known connected network). Offline views are lazy-registered and rendered outside the main app Suspense; reconnect restores app content with store state preserved.
- Each gated app owns its offline UI (`BrowserOffline`, `LibraryOffline`, `GamesOffline`, `MusicOffline`); `AppOfflineFallback` is only an emergency fallback when no offline view is registered.
- Mail is intentionally not gated: offline it remains usable for cached folders/search/reading/navigation with `Offline` badges, while read/star/trash/restore and contact sending are disabled and no-op in the store. Opening an unread message offline does not mark it read; skipped changes are not replayed on reconnect.
- Enforce offline restrictions at the store boundary as well as disabled UI: Music playback mutations and Mail mailbox mutations check connectivity. System volume and other non-Wi-Fi settings remain available.

## Crash Isolation

- Use `react-error-boundary` with the shared `ErrorFallback`: `renderAppContent` wraps each lazy app per window (`resetKeys` include window/app ID, Retry + Close window), each lazy Code terminal pane is wrapped independently (Retry + Close terminal), and `App` wraps the desktop shell (Retry + Reload page). `onError` logs with `console.error`.
- Keep failures scoped to the affected window, pane, or shell; do not add a single unguarded boundary around the whole feature tree.
