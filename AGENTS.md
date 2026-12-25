# AGENTS.md

Personal portfolio site built with React 19, TypeScript, Vite 8, Tailwind CSS 4, and shadcn/ui (Base UI). Runtime & package manager: Node 22, pnpm 12.

## Commands

- `pnpm check`: full gate (`format:check && typecheck && lint && test:coverage && build`) used in CI, deploy, and pre-commit (`.githooks` via `prepare`). Coverage thresholds are enforced here.
- `pnpm test -- src/App.test.tsx` (or `pnpm vitest run <file>`): run a single test file.
- `pnpm format`: format `**/*.{ts,tsx}` with Prettier; `pnpm format:check` enforces formatting in CI.
- **Typecheck gotcha:** `pnpm typecheck` (`tsc --noEmit` on root `tsconfig.json`) checks zero source files because root only holds project references. Run `pnpm build` (`tsc -b`) for real type-checking.

## Workflow & Rules

- **Update only when needed:** Only edit files, docs, or configs when needed for the task; do not break existing structure, contracts, or conventions.
- Keep refactors behavior-preserving: move code in small steps, update imports/tests, and run `pnpm check`. Do not change UI/API contracts or add features during cleanup unless fixing a clear bug.
- **Keep tests in sync:** Every new feature or behavior change must add or update tests covering the affected behavior, including meaningful edge and error cases. Every bug fix must include a regression test. If an intentional behavior change alters existing expectations, update the affected tests to assert the new contract instead of leaving stale assertions.
- **Keep docs in sync:** When features, behavior, structure, scripts, or dependencies change, update `AGENTS.md` (and `README.md` when user-facing or setup details change) in the same change set. Keep the README feature list short; put technical details here.
- **Do not weaken the gate:** Never lower coverage thresholds, exclude source files, skip tests, or remove assertions just to make `pnpm check` pass; add or fix tests instead.
- Bump `version` in `package.json` once per logical change set/feature group (not per edit, follow-up fix, review tweak, or UI iteration; keep all related iterations under the same bump until the group is complete/committed) using SemVer:
  - `PATCH`: fixes, docs, chores
  - `MINOR`: backward-compatible features or pre-1.0 breaking changes
  - `MAJOR`: breaking changes
  - Run `pnpm pkg set version=<x.y.z>` (works on a dirty tree) in the same commit. Do not create tags or publish.
  - Before bumping, check `git diff`/`git log` for an existing uncommitted bump in the current feature group; reuse that version instead of bumping again. For example, multiple Music fixes and tweaks developed together belong to one single bump from the last committed version.
- Follow Conventional Commits (`feat(dashboard): ...`, `chore(ci): ...`).
- **Do not commit, push, or open a PR unless explicitly asked.** Leave changes uncommitted and report what changed.

## Code Conventions

- **Imports:** Always use `@/*` (`src/`), including in tests.
- **Naming:** `kebab-case` for files; `PascalCase` named exports for components (only `App` uses default export for `main.tsx`); `useX` for hooks; `camelCase` named functions for helpers. Avoid barrel files unless preventing deep import cycles.
- **Layer boundaries (one-way):** `lib` (no app imports) -> `store` (acyclic) -> `features` (`lib`, `store`, shared `components`) -> `layouts` (`features`) -> `App` (`layouts`, shared `components`, shared hooks).
- **Feature ownership:** Features must not import other features. Put shared providers, hooks, components, helpers, and stores at the root (`src/components`, `src/hooks`, `src/lib`, `src/store`); coordinate cross-feature UI in `layouts/` via transient store state (for example `SessionActionsHost`). Keep single-feature logic in `features/<feature>/{lib,hooks}/` and promote it only when multiple features need it.
- **Per-window state:** Every spawned app window must own independent state; never store per-window view state in flat shared store fields. Pass `windowId` from `renderAppContent` into the app and follow the per-window session architecture in `### State & Persistence` (or component-local state for ephemeral UI).
- **Pure `lib`:** Put pure helpers, formatters, parsers, validators, constants, and domain math in `src/lib/<domain>/<name>.ts` (shared helpers in `src/lib/common/` or `src/lib/utils.ts`) without React, Lucide icons, UI components, or Zustand state. Icon-to-app/domain mappings belong in shared components (`app-icon`, `wifi-signal-icon`).
- **Formatting:** Prettier with no semicolons, double quotes, LF, 80-col width, and `prettier-plugin-tailwindcss` (`src/index.css`, `cn`, `cva`).
- **Styling & UI primitives:**
  - `components.json` uses `base-nova` wrapping `@base-ui/react`. Add components via `pnpm dlx shadcn@latest add <component>`.
  - Use `cn` from `@/lib/utils` in app/feature code; direct `"cn"` imports are limited to `src/components/ui/` primitives. Do not add `clsx` or `tailwind-merge`.
  - Use primitives from `src/components/ui/` for interactive controls (`Button`, `InputGroup`, `Input`, `Textarea`, etc.) instead of styled raw HTML elements.
  - Use structural and semantic primitives instead of raw equivalents whenever they fit: `Table*` for tables, `Checkbox` for checkboxes, `Separator` for `<hr>`/divider divs, `Label` for labels, `Field`/`FieldDescription`/`FieldError` for form hint/error wiring, `Tooltip*` for custom hover tooltips, `ScrollArea*` for styled scroll containers, and `Item*`/`Empty*`/`Alert*` for repeated row, empty, and notice patterns.
  - Prefer existing shadcn/Base UI primitives for UI patterns they already cover (`Card`, `Item`, `Empty`, `Alert`, `Badge`, `Button`, `Field`, `InputGroup`, `Sidebar`, etc.); do not hand-roll generic `div`/`section`/`aside`/`button` markup with duplicated Tailwind styling unless no suitable primitive exists or it is purely a layout/content wrapper.
  - In custom renderers (Markdown/HTML mappings and render-prop components), map semantic tags and controls to `src/components/ui/` primitives when available, preserving required DOM/test contracts (for example, `Table` still renders a `<table>` and `Checkbox` still exposes its hidden `type="checkbox"` input).
  - Before finishing UI work, audit touched and adjacent components for raw HTML that duplicates an available primitive (`table`, `input`, `label`, `hr`, custom tooltips/scrollbars/empty/error rows); migrate it, and add a missing shadcn primitive via the CLI only when no existing component can cover the pattern.
  - Raw semantic HTML remains acceptable for layout/content wrappers and required integration mount points (e.g. terminal mount, motion frames, semantic landmarks) when it does not duplicate a primitive's styling or behavior.
  - Follow official shadcn block patterns (e.g. `sidebar-09` → `SidebarProvider`, `Sidebar`, `SidebarMenu`, `SidebarFooter`, profile dropdown) and adapt data into them instead of rewriting the block from scratch.
  - Only add new generic components to `src/components/ui/` when a pattern repeats and no existing primitive can cover it via props, variants, or `className`.
  - Put reusable or component-specific styles in `cva` variants on the UI primitive; keep `className` for layout, positioning, or one-off state.
- **Modularity:** Keep components roughly under 200-300 lines and avoid single-caller abstractions.
- **Documentation:** Document exported APIs (functions, hooks, stores, important types/constants) with concise English JSDoc. Use inline comments only for non-obvious logic, invariants, or “why”; skip generated `src/components/ui/**` and trivial JSX/styling/imports.

## React & Performance Rules

- **Hooks order:** Call all hooks unconditionally at the top of components/hooks, before any early return or conditional branch.
- **Store subscriptions:** Never subscribe to an entire Zustand store with `useStore()`. Select only the slices/actions a component needs; use `useShallow` from `zustand/react/shallow` for multi-field selectors, and memoize derived collections/counts when inputs change independently.
- **Render purity:** Do not read browser globals (`window`, `matchMedia`, `document`, `localStorage`) or the current time during render except guarded lazy state initializers or SSR-safe helpers. Track OS/browser state in effects and expose resolved values through context (for example `ThemeProvider`'s `resolvedTheme`); consumers must not recompute media queries in render.
- **Stable render mappings:** Do not define component renderers, plugin arrays, or large config maps inside render. Hoist static Markdown/UI mappings and plugins to module scope; memoize only dynamic parts with `useMemo`/`useCallback`, and pass stable callbacks/resolvers to heavy children.
- **Event listener effects:** Keep global/window/pointer/keyboard listener effects stable. Sync latest props/state into refs via an effect (never during render) instead of re-registering listeners on fast-changing state; use functional state updates that return the previous value when unchanged, and always remove listeners and cancel timers/rAFs on cleanup.
- **High-frequency gestures:** Coalesce pointermove/resize/wheel work with `requestAnimationFrame`, use `{ passive: true }` for non-blocking listeners, and flush pending updates on pointerup/blur so the final gesture state is not lost.
- **Effects & async:** Use effects only for external synchronization; combine dependent initialization into one sequenced effect instead of duplicate effects. Guard async updates against abort/unmount/stale results and handle promise rejections explicitly.
- **Optimize deliberately:** Prioritize real subscription, listener, and remount problems over cosmetic `useMemo`/`useCallback` churn. Keep performance work behavior-preserving and avoid unrelated UI/API changes.

## Project Structure

- `src/lib/`: framework-free helpers and domain logic, grouped by domain:
  - `browser/`:
    - `browser.ts`: KSE URL resolution, search/ranking/filtering/highlighting, titles, barrel-roll check, and canonical `theme`/`stack` slug parsing via `projects.ts` maps.
    - `projects.ts`: KSE registry (`PROJECT_SITES`, `SITES`, `SUGGESTED_QUERIES`).
  - `code/`:
    - `workspace.ts`: virtual workspace files (`README.md`, `profile.ts`, and generated skill files), path lookup, and explorer tree (`WORKSPACE_TREE`).
    - `session.ts`: pure per-window editor session helpers (initial state, normalize, open/select/close file, toggle folder).
  - `common/`: `date.ts`, `initials.ts`, `markdown.ts` (heading slugs and anchor-hash decoding), `dom.ts` (`isEditableTarget`).
  - `skills/`:
    - `skills.ts`: skill categories (`SKILL_CATEGORIES`, `Skill`), and aggregate helpers.
    - `files.ts`: deterministic JSON, YAML, Markdown, and aggregate serializers plus generated `SKILL_FILES`.
  - `library/`:
    - `books.ts`: `Book`, `BookStatus`, and the 18 seeded `READING_BOOKS` entries (13 finished, 5 reading) with ratings, reviews, covers, and Goodreads links; unfinished books store `rating: null` and `review: null`.
    - `library.ts`: pure shelf/sort/layout metadata, search/shelf filtering, combined filtering and sorting, stats/average rating, rating labels, summary copy, and synopsis/review paragraph splitting.
  - `mail/`:
    - `platforms.ts`: sender metadata for GitHub, LinkedIn, and Instagram, real profile URLs, the WhatsApp contact URL, and contact link list.
    - `mail-data.ts`: 6 seeded notification emails, `getMailMessage`, and `MAIL_MESSAGES`.
    - `mail.ts`: `MailState`/`MailFolder` types, `MAIL_FOLDERS`, initial state, folder filtering, search tokens, and unread count.
  - `music/`:
    - `tracks.ts`: 10-track CC0 HoliznaCC0 lofi catalog (`TRACKS`, `TRACK_IDS`, `getTrack`, `MUSIC_CREDIT`) with ids, metadata, actual durations, artwork palettes, and base-relative `src` under `/music/`.
    - `queue.ts`: repeat modes, queue normalization with catalog fallback, shuffle keeping the active track first, catalog-order restore, and next/previous lookup with wrap-around.
    - `volume.ts`: volume sanitization, squared combined system×player gain, and near-silence visualizer gain scaling.
    - `format.ts`: music time formatting.
    - `state.ts`: default player volume, initial/normalized persisted state, and position clamping that preserves the exact track end.
    - `spectrum.ts`: pure aggregation of audioMotion octave-band bars into four equalizer bands.
    - `engine.ts`: `MusicEngine` singleton over native `<audio>` with an injectable audio factory, direct element-volume gain, seek retries, media event callbacks, a lazily created pre-gain Web Audio graph exposed via `getAudioGraph()`, and disposal.
  - `session/`:
    - `password.ts`: shared Web Crypto SHA-256 verification (`isPasswordHash`).
    - `profile.ts`: `USER`, `MACHINE`, and `getDeviceName()`.
    - `session.ts`: auto-lock timing/activity persistence, shutdown helper, and `isLockScreenPassword`.
  - `system/`:
    - `network.ts`: Wi-Fi catalog, latency, password check (`isWifiPassword`), and connection eligibility (`canConnectWifi`).
    - `theme.ts`: theme types, system theme detection, and transition suppression.
  - `terminal/`: `terminal-shell.ts`.
  - `window/`: `apps.ts`, `window-geometry.ts`, `window-layout.ts`.
  - `utils.ts`: shared `cn` helper (kept at root for shadcn).
- `src/components/theme-provider.tsx`: shared `ThemeProvider`, context, and theme state type used by the app entry and features (consumed via `useTheme`).
- `src/components/app-icon.tsx`: shared app-id to Lucide icon mapping (`AppIcon`/`getAppIcon`) for dock and window titles.
- `src/components/wifi-signal-icon.tsx`: shared Wi-Fi strength to Lucide signal icon mapping for OSD and control center.
- `src/components/markdown-preview.tsx`: shared sanitized Markdown renderer for project READMEs and Code previews.
- `src/components/terminal-surface.tsx`: shared xterm surface hosted by the Terminal app and the Code panel.
- `src/components/music/`: shared Music UI and playback integration: `music-artwork`, `music-equalizer-bars` (live spectrum bars driven by `audioMotionAnalyzer` over the engine's pre-gain Web Audio source with octave-band aggregation and adaptive per-band normalization so bars rise from the bottom, fading to baseline when effective gain is near silence or muted and gliding down via CSS transition on pause unless reduced motion is requested), `music-seek-slider`, `music-transport-controls`, `music-media-card` (floating card below the control center that opens/focuses Music), and `music-playback-host` (mounts the singleton engine once, wires engine events, syncs volume gain, saves position every 5s and on `pagehide`, and pauses/disposes on unmount).
- `src/components/ui/`: shadcn/Base UI primitives only.
- `src/features/<feature>/components/`:
  - `browser/`: `shell/`, `pages/` (`ErrorPage`, `SnakeGame`, etc.), `search/`, `project/`, `shared/`.
  - `code/`: `code-app` (store connector), `code-workspace` (resizable split, terminal panel, status bar), `code-explorer`, `code-tab-strip`, `code-file-viewer`, `code-terminal-panel` (terminal tabs and split layout), `code-terminal`, `highlighted-code`, `highlighter` (Shiki loader), and `file-type-icon`.
  - `library/`: `library-app` (store-connected container-query three-pane layout with compact catalog/detail panes), `library-rail`, `library-catalog` (search, sort menu, grid/list layout toggles, empty states), `book-card` (shadcn `Card` grid cells or compact `Item` list rows), `book-cover` (lazy remote image with typographic fallback), `rating-stars` (fractional fill), and `book-detail` (synopsis, review, Goodreads link).
  - `mail/`: `mail-app` (container-query layout and local selection), `mail-rail`, `mail-list`/`mail-list-item`, `mail-reader`, `mail-account-card`, `mail-contact`/`contact-form`, and `platform-logo` (SVGL sender icons plus a Lucide WhatsApp glyph).
  - `music/`: `music-app` (container-query shell with searchable track list main view, global footer media player, and queue sidebar toggled from the player that becomes a right-side `Sheet` below 640px), `music-browse` (main track list header/search) / `music-track-row`, `music-player-bar` (footer artwork, metadata, status, seek, transport, vertical volume popover, and Queue toggle), `music-queue-panel`, and `music-side-panel` (right queue sidebar).
  - `osd/`: unified setting/Now Playing OSD (`setting-osd.tsx`, `now-playing-osd.tsx`).
  - `session/`: `screens/` and `actions/` (including `SessionActionsHost` connected to the session store).
  - `theme/`: `brightness`, `night-light` overlays.
  - Top bar: `top-bar.tsx` with `status/` (including `music-status.tsx` for the current track, animated playback indicator, and centered popover with seek, transport controls, and Exit Music) and `control-center/` (`quick-settings`, `wifi-network-panel`, `control-center-card`, `control-center-menu`).
- `src/features/<feature>/hooks/`: state, effects, and gesture hooks (no JSX in hooks); `browser/hooks/` (`use-project-readme`, `use-synthetic-load`); `session/hooks/` (`use-auto-lock`, `use-shutdown-site`); `music/hooks/use-music-compact-layout.ts` (ResizeObserver `<640px` container breakpoint) and `music/hooks/use-scroll-active-track.ts` (smoothly scrolls the active track row into view); `code/hooks/use-highlighted-code.ts` loads Shiki from `features/code/components/highlighter.tsx`.
- `src/features/<feature>/lib/`: pure feature-local helpers: `browser/lib/{readme,snake}.ts` (README fetching and Snake logic), `mail/lib/contact.ts` (Zod `contactFormSchema`/`ContactFormValues`, `CONTACT_EMAIL`, `buildMailtoUrl`), `dock/lib/dock.ts` (dock instances), and `window-manager/lib/resize-config.ts` (resize cursors/handles).
- `src/layouts/`: shell layout (`desktop-layout.tsx`) and lazy app content registry (`app-content.tsx`).
- `src/hooks/`: shared hooks (`use-mobile.ts`, `use-xterm.ts`, `use-theme.ts`, `use-terminal-host.ts`).
- `src/store/`: Zustand stores (`settings`, `windows`, `session`, `browser`, `editor`, `terminal`, `library`, `mail`, `music`, `music-playback`, `storage`).

## Architecture

### Desktop & Windows

- Single-page desktop app (`src/main.tsx` wraps `App` in `ThemeProvider`). Below `768px` (`useIsMobile`), `App` shows a mobile-unavailable alert.
- `DesktopLayout` renders `TopBar`, `WindowLayer`, and `Dock` over `--wallpaper` (`/orb-light.webp` and `/orb-dark.png` via `.light`/`.dark`), hosts `SessionOverlay`/`SessionActionsHost`, and runs `useAutoLock`/`useShutdownSite`; lazy app rendering lives in `layouts/app-content.tsx`.
- `WindowLayer` supports drag, resize, edge/corner snap previews (half/quarter), top-edge maximize, unsnap on drag, and neighbor resize along shared snap edges.
- `Dock` uses `motion/react`, sizes its card to the content (`w-fit`), measures the rendered card with `ResizeObserver` for overlap and peek bounds, displays window indicators, auto-hides when overlapping a window, and reveals only when the pointer reaches the bottom window edge, staying open while hovering the dock.

### Theme, OSD & Control Center

- Shared `ThemeProvider` (`src/components/theme-provider.tsx`, consumed via `useTheme` in `src/hooks/use-theme.ts`) toggles `.light`/`.dark` on `<html>`, persists to `"theme"`, exposes `theme`/`resolvedTheme`, and follows `prefers-color-scheme` in `system` mode (`src/lib/system/theme.ts`); features never import the theme feature directly.
- `NightLight` applies a pointer-events-none warm overlay (`strength` 0-100, default 80); `Brightness` adds a dim layer above it (up to `0.75` opacity at `0`).
- `SettingOsd` is the unified top-center OSD for setting changes and Now Playing: settings/theme events show a contextual card for `1.8s` (airplane mode takes precedence over induced Wi-Fi/Bluetooth changes), and a transition into `playing` shows the media card with `NowPlayingOsd` for `4.5s`, holding while hovered or focused; setting events replace media and suppress new media cards while active, and repeated `playing` snapshots do not re-trigger.
- Control center Wi-Fi tile expands (`Collapsible`) to list `WIFI_NETWORKS` and `Auto-connect` inside `wifi-network-panel.tsx`. Open/unlocked networks connect on click; locked networks without saved unlock show an inline password form with hint; clicking the active network disconnects. `ControlCenterMenu` renders the shared `MusicMediaCard` (artwork, metadata, transport, seek; opens/focuses Music) as a separate floating card below the `ControlCenterCard` panel, and the control center labels the system slider `System volume` to distinguish it from the player volume. `SessionActionsOverlay` opens via transient `sessionActionsOpen` state in `store/session.ts` and is hosted by `DesktopLayout`, keeping top-bar decoupled from the session feature.

### State & Persistence

- **Per-window state architecture:** Each spawned window owns independent state. Persisted window state lives in a store as `sessions: Record<windowId, Session>`; app components receive `windowId`, select/update only their own session, and store actions take `windowId` as the first argument. `windows.ts` creates sessions with `ensureSession(windowId)` when opening an app window and removes them with `removeSessions(windowIds)` on `closeWindow`, `quitApp`, and `resetWindows`; apps idempotently ensure their session on mount so restored windows and first renders work. Use component-local state for ephemeral per-window UI that need not survive unmount (Mail navigation: folder, query, selection, compact pane) and the shared persisted store only for deliberately cross-window data (Mail read/starred/trashed ids). Browser, Code, Terminal, and Library follow persisted per-window sessions. Test multi-window independence and session cleanup.
- Zustand stores use `persist` with `localStorage` (memory fallback in tests) and exclude transient fields. Fresh sessions start on the lock screen; `shutdown` persists as `lock`.
- `settings.ts`: toggles (`wifi`, `bluetooth`, `airplane`, `nightLight`, `caffeine`), audio/brightness, `wifiNetworkId` (default `KyraNet`), `unlockedWifiIds` (IDs only, no passwords), `wifiAutoConnect`, `lastWifiNetworkId`, and `fingerprintEnabled`. Airplane mode disables Wi-Fi/Bluetooth and clears `wifiNetworkId` without restoring prior state; Wi-Fi/Bluetooth remain toggleable while airplane mode is active. Device settings and unlocked networks survive lock/logout/shutdown.
- `windows.ts`: layout, z-order, bounds; provides `openOrFocusApp` (opens, focuses, or restores minimized windows); initializes browser/editor/library sessions on open; cleans up browser/terminal/editor/library sessions on close; stops and resets Music playback on quit/reset; resets all on quit/shutdown/reset.
- `browser.ts`: persists `sessions` under `"browser"` (history capped at 50 per tab); keeps transient `loads` (`{ networkId, revision }`) and per-window `visitedPages` (capped at 200 URLs/window) in memory.
- `editor.ts`: persists per-window `openFiles`, `activeFileId`, `expandedFolders`, `terminalOpen`, `explorerSize`, and `terminalSize` under `"editor"` (`localStorage`/memory fallback); normalizes stale paths, sanitizes panel state/sizes, and removes sessions on close/quit/reset.
- `terminal.ts`: persists per-window terminal transcripts/state in `localStorage`; clears on close/quit/reset or when active username changes.
- `library.ts`: persists per-window `sessions` keyed by window id under `"library"` (`localStorage`/memory fallback), each holding the Library shelf, search query, sort order, catalog layout, selected book, and compact pane so windows stay independent while minimizing, restoring, or reloading preserves each view; sessions are cleaned up on close/quit/reset.
- `music.ts`: persists global (not per-window) Music state under `"music"` (`localStorage`/memory fallback): active flag, queue, current track, position, shuffle, repeat, and player volume, normalizing untrusted state on rehydrate. Opening/focusing Music, mounting `MusicApp`, selecting a track, or starting playback activates the session; `resetPlayback` deactivates it while keeping player volume. Closing/minimizing Music does not touch it; `MusicStatus` and `MusicMediaCard` render only while the session is active.
- `music-playback.ts`: transient (unpersisted) playback service state: status (`paused`/`loading`/`playing`/`error`), current time/duration/error, guarded play-request tokens, and actions for play/pause/next/previous/repeat/ended/seek/position persistence/stop-and-reset.
- `session.ts`: tracks active user and lock/logout/shutdown state (`USER.username@MACHINE.hostname`, `getInitials`); `lock()` pauses Music while keeping track/position.

### KSE Browser

- Lazy-loaded via `BrowserApp` (connects store and ensures session) over `BrowserWorkspace` (renders from explicit session prop).
- Renders declared local React views only—no `<iframe>`, external page embeds, or raw anchors in rendered content.
- Routing on `https://www.kse.com` (`kse.com`): `/` (home), `/search?q=&theme=&stack=` (search), `/blocked?url=` (blocked page, internal URL resolution with 404 on unknown paths and recursion depth capped at 5). Project subdomains `https://{nida,terasandi,gambling-blocker,simba,quran-api,kyraos}.kse.com` serve project pages; unknown paths on KSE hosts return `not-found` (404). Invalid hosts/schemes/ports/credentials route to `blocked`.
- Project pages fetch README from `raw.githubusercontent.com` (`HEAD/README.md`) and render it through `ProjectReadme` → shared `MarkdownPreview`: relative URLs resolve against the repo, hash links scroll within the page, link clicks route through `onNavigate` to `blocked`, and `ProjectMetaStrip` + `ProjectSiteDetails` form the fallback. Stack icons use `@ridemountainpig/svgl-react` with Lucide fallbacks.
- Online state requires `wifi: true` and `wifiNetworkId` set. Snapshot `loads` prevents Wi-Fi/network/tab toggles from swapping loaded content; `useSyntheticLoad` simulates network latency unless cached in `visitedPages`.
- `ErrorPage` handles `not-found`, `blocked`, and `offline` (`ERR_INTERNET_DISCONNECTED`) via `ERROR_PAGE_CONTENT`. Only `offline` exposes `Feeling bored?` to toggle `SnakeGame` (`AnimatePresence`, respects reduced motion).
- Search supports empty/all-projects listing, `Combobox` multi-filter by `theme`/`stack` (synced to URL params via history replace), barrel-roll spin on `do a barrel roll`, and lucky project open on empty query. Tabs support add/close/pin, back/forward (50), reload, and address-bar URL-vs-search routing.

### Library

- Lazy-loaded via `LibraryApp` (receives `windowId` from `renderAppContent` and ensures its session) over the persisted per-window `useLibraryStore` (`"library"`). Shelf, search query, sort order, catalog layout, selected book, and compact pane are keyed by window id so multiple Library windows are independent, while minimizing/remounting and reloading preserve each window's view; sessions are removed on window close/quit/reset.
- Data comes from `src/lib/library/books.ts` (reading hobby entries). The rail shows All Books, Reading, and Finished counts; catalog search matches title, author, review, and synopsis tokens, the sort menu orders by added, title, rating, or year, and the toolbar toggles grid cards or compact list rows.
- `LibraryApp` uses `@container/library` and `SidebarProvider`/`Sidebar` rail (`52px`) matched to the Mail pattern: below `@2xl/library` (672px) the catalog and detail panes swap via card selection and the Back button; wider windows show rail, catalog, and detail together. Selecting a shelf resets search and selects the first visible book; filtering keeps the current selection when still visible, otherwise selects the first result or clears it. Store actions update selection, pane, shelf, search, and sort atomically.
- `BookCover` loads remote covers lazily with `referrerPolicy="no-referrer"` and swaps to a deterministic typographic fallback on error; `RatingStars` renders unrated copy or a 5-star fractional fill with accessible rating label. `BookDetail` shows status badge, cover, year, author, rating, Goodreads link (new tab), synopsis paragraphs, and review or reading/no-review fallback.

### Mail

- Lazy-loaded via `MailApp` from `DesktopLayout` for the `mail` app; per-window navigation state (folder, query, selection, compact pane) lives in component-local state, while shared mailbox flags persist globally in `useMailStore` with no per-window cleanup.
- Seed data in `src/lib/mail/`: 6 simulated account emails (two each from GitHub, LinkedIn, and Instagram), platform metadata with real profile URLs and a WhatsApp contact URL (`wa.me/6289627030604`), and pure folder/search helpers; a Zod contact schema with mailto helpers lives in `src/features/mail/lib/contact.ts`. No real messages are sent.
- `MailApp` uses container queries on the window root (`@container/mail`): below `@xl/mail` (576px) the rail swaps between list and reader panes (`Back` returns to the list); wider windows show rail, list, and reader together. Do not use viewport `useIsMobile` here.
- `useMailStore` persists only `readIds`, `starredIds`, and `trashedIds` in `"mail"` (`localStorage`/memory fallback). Opening an unread message marks it read; reader actions toggle read/star and trash/restore, selecting the next visible message after removal. Search filters across subject, body, bullets, and platform metadata.
- Rail folders: `Sidebar` (`collapsible="none"`, wrapped by `SidebarProvider` in `MailApp`) with `SidebarMenuButton` items for Inbox (unread badge), Unread, Starred, Trash (trashed count badge), and Contact; `SidebarFooter` profile menu offers Contact, Copy email, and GitHub (dropdown/tooltip/field/label primitives live in `src/components/ui/`). Rail, list, and reader follow the shadcn `sidebar-09` three-pane pattern.
- `PlatformLogo` renders SVGL marks for GitHub, LinkedIn, Instagram, and WhatsApp. `MailAccountCard` uses `Card` primitives to link every sender's real profile with `Open Account` in a new tab and notes the simulated email. Contact view replaces list/reader with profile links (including WhatsApp), SVGL-marked social and Gmail email buttons, and a validated form that hands off to the default mail app via `mailto:`.

### Music

- Lazy-loaded via `MusicApp` for the `music` app; `MusicMediaCard` (floating card below the control center) opens or focuses it through `openOrFocusApp("music")`, while `MusicStatus` (top bar, `lg` and wider) opens a centered popover with the current track, seek slider, transport controls, a `Hide Music`/`Show Music` toggle that calls `toggleAppMinimize("music")` to minimize every visible Music window or restore all of them (opening one when none exist), and an `Exit Music` action that calls `resetWindows()` to stop playback, close all windows, and deactivate Music so both the tray and control-center card disappear. Both surfaces render only while the Music session is active and the current track is known.
- Playback is a system-wide singleton rather than a per-window service: `DesktopLayout` mounts `MusicPlaybackHost` once to own the `musicEngine` instance, wire engine callbacks into `useMusicPlaybackStore`, sync volume gain, and save playback position every 5s while playing and on `pagehide`. Closing or minimizing the Music window leaves playback untouched.
- Audio uses native `<audio>` for playback. On first playback the engine lazily creates a Web Audio graph (`MediaElementAudioSourceNode` → `GainNode` → destination) and exposes its pre-gain source via `getAudioGraph()`, falling back to direct element volume when Web Audio is unavailable. `MusicEqualizerBars` uses `audiomotion-analyzer` in headless mode (`useCanvas: false`, `connectSpeakers: false`, `mode: 8` octave bands, FFT 2048, smoothing 0.75) with the shared context/source; audioMotion drives its animation loop via `onCanvasDraw`, `getBars()` data is aggregated into four bands, existing adaptive normalization animates the DOM bars while respecting reduced motion, and visible height scales with `spectrumGainScale(engine.getGain())` so mute or near-silence flattens the bars. System volume (`settings.volume`) and player volume still combine through `effectiveVolumeGain`; there is no equalizer or tone shaping.
- Player volume (Music view, persisted) is independent from system volume (`settings.volume`), and system volume changes use the setting OSD title `System volume`.
- Supported controls: play/pause, previous/next, scrubbable seek, queue selection with searchable track list, shuffle (keeping the active track first), repeat (`off`/`all`/`one`), and separate player volume. Previous/next always start playback of the selected track, including from paused or error state. Playback wraps around the queue: next or a finished track at the end returns to the first track, and previous at the first track moves to the last track; repeat `one` keeps looping the current track. Catalog credit reads `HoliznaCC0 — Public Domain Lofi (CC0)` and all 10 MP3s are bundled in `public/music/`.
- Lifecycle: `session.lock()` pauses playback while preserving track/position; `quitApp("music")`, `resetWindows()`, logout, and shutdown call `stopAndReset()` to stop the engine, deactivate Music, and reset queue/current/position/shuffle/repeat while preserving player volume; reloading restores the persisted active/track/queue state paused with no autoplay.
- `MusicApp` uses `@container/music` with `useMusicCompactLayout` (`<640px` compact): the main content is the searchable track list, the global media player is fixed in the app footer, and its Queue button toggles the right-hand queue sidebar; compact windows show the queue as a right-side `Sheet` instead. The queue toggle lives in component-local state and closes on remount when crossing the breakpoint. Both the catalog and queue panel auto-scroll the active track row into view when the current track changes.

### Code

- Lazy-loaded via `CodeApp` (connects the persisted per-window session store) over `CodeWorkspace` (pure props, explicit session). Default session opens `README.md` and `skills/frontend.json` with `frontend.json` active; closing all tabs shows an empty state with `Open README.md`.
- Shared skill data lives in `src/lib/skills/`: deterministic serializers generate `skills/frontend.json` (JSON), `skills/backend.yaml` (YAML), `skills/tools.md` (Markdown table), and root aggregate `skills.json` (flat rows with `category`). Each skill carries only a `name`; `README.md` and `profile.ts` focus values in `workspace.ts` derive from `SKILL_CATEGORIES`.
- Virtual workspace (`src/lib/code/workspace.ts`) adds dummy `README.md` and `profile.ts` to the generated skill files. Explorer uses `Sidebar`/`Collapsible` with active-file (`aria-current="page"`) and open-file indicator states; `skills` folder starts expanded and can be collapsed.
- Layout uses shadcn `ResizablePanelGroup` (`orientation="horizontal"`): explorer panel default 26%, min 18%, max 42%; editor panel remainder. The editor area is a nested vertical group with an optional terminal panel below the viewer. Panel ids are stable (`code-explorer`, `code-main`, `code-editor`, `code-terminal`) and `defaultLayout` + `onLayoutChanged` persist explorer width and terminal height (`EDITOR_PANEL_LIMITS`) through the editor session. `CodeTabStrip` scrolls the active tab into view and supports select/close. Focused active tab has `role="tab"`/`aria-selected`; files are read-only.
- A bottom status bar toggle (`Toggle`, `Ctrl+Backquote` while the focused Code window is mounted) opens the terminal panel and shows an inline `Badge` with the open terminal count (`Terminal` when empty, `1 Terminal`, …; variant switches between `outline`, `secondary`, and `default` based on count/open state) plus the active file path, read-only badge, line count, and language beside the toggle. `CodeTerminalPanel` renders terminal tabs with add/select/close controls, horizontal (side-by-side) and vertical (stacked) split toggles, and lazy `CodeTerminal` panes; `exit` closes its pane (or the panel when it was the last one). Split toggles with fewer than two panes create a new terminal, and the active split orientation toggles back to the single active terminal view. Open state, terminal list, active pane, next terminal number, split orientation, per-orientation split pane sizes, and panel sizes live in the persisted editor session, so minimizing (which unmounts the window via `WindowLayer`) and restoring preserves them; split resize changes persist through `onLayoutChanged` when `meta.isUserInteraction` is set. Each pane maps to its own terminal store session key (`codeTerminalSessionId`: `window-1` for `terminal-1`, `window-1:terminal-N` for extras), so transcripts persist across panel close/reopen and reload, clean up when the pane or host window closes, share the global terminal store, and delegate `open`/`theme` effects just like the standalone Terminal app via the shared `TerminalSurface` + `useXterm`.
- Syntax highlighting uses Shiki (`github-light`/`github-dark`) via `features/code/components/highlighter.tsx`, imported on demand by `useHighlightedCode` only for workspace languages (`json`, `yaml`, `markdown`, `typescript`), with line numbers and a per-window wrap toggle. The highlighter chunk and grammars load lazily; plain text renders while loading. Markdown files add a Preview toggle that swaps the editor for the shared `MarkdownPreview` and hides Wrap.
- Shared `MarkdownPreview` (used by Code and `ProjectReadme`) uses `react-markdown` + `remark-gfm` + `rehype-raw` + `rehype-sanitize`, maps tables/checkboxes/`hr`/links to shadcn primitives (`Table*`, `Checkbox`, `Separator`, `Button`), generates heading ids, and strips unsafe links/scripts. Links render as routed buttons when `onNavigate` is supplied (hash links scroll in-page), otherwise as safe anchors where external HTTP(S) links open in a new tab.
- Preview and wrap are local component state; open tabs, active file, expanded folders, terminal open state, and panel sizes persist per window via `editor.ts`.

### Terminal & Session

- **Terminal:** Lazy-loaded in `AppWindow` through shared `TerminalSurface` + `useXterm` (with `useTerminalHost` sharing effect-to-store wiring between the Terminal app and Code terminal panes) (`@xterm/xterm` + `@xterm/addon-fit`, `ResizeObserver`, and `MutationObserver`) over `src/lib/terminal/terminal-shell.ts`; the same surface is embedded in Code. Supports line editing, history, tab completion, fake filesystem, and commands `theme` (`light`/`dark`), `open` (finder, browser, code, library, mail, music), `exit`, and `skills`. Shares generated skill files from `src/lib/skills/files.ts`: `ls` lists `skills/` and `skills.json`, `ls skills` lists category filenames, `cat skills.json`/`cat skills/<file>` prints generated contents, and `skills` defaults to `--list` with `--json` and `--category <frontend|backend|tools>` options plus usage errors for bad flags/categories. `skills` is in `COMMAND_NAMES` and help.
- **Session:** Control center Settings/Session opens the Lock/Logout/Shutdown overlay (`Esc`/`L`/`O`/`S`; Logout/Shutdown require a second click to confirm). Overlay open state is transient in `useSessionStore` (`sessionActionsOpen`) and reset on screen transitions. Lock screen validates password via `isPasswordHash`, displays `getDeviceName()`, and notes fingerprint status (`fingerprintEnabled`). Lock pauses Music while preserving its track/position; logout and shutdown stop Music and reset playback. Auto-lock runs after `AUTO_LOCK_MS` (15 min) via `useAutoLock` unless `caffeine` is active, persisting activity in `"auto-lock-activity"`. Shutdown tries `window.close()` and falls back to `about:blank`.

## Testing & Deployment

- **Tests:** Vitest is configured in `vitest.config.ts` with `globals: true`, so tests use `describe`, `it`, `expect`, `vi`, and hooks without importing from `vitest`. Node is used by default (`src/**/*.test.{ts,tsx}`) for store and pure lib tests; guard `window`/`matchMedia` usage in initializers and effects so non-DOM tests stay SSR-safe.
- **DOM component tests:** Opt in per file with `// @vitest-environment jsdom`. Use `@testing-library/react` (`render`, `screen`, `within`, `waitFor`) and `@testing-library/user-event` for interactions instead of raw DOM events or HTML string assertions. `src/test/setup.ts` loads jest-dom matchers, runs Testing Library `cleanup()` after each test, and polyfills `matchMedia`, `scrollIntoView`, `window.scrollTo`, canvas `getContext` (null fallback), and `ResizeObserver` for jsdom. Flush Base UI ScrollArea microtasks and lazy/suspended resources with `await act(async () => {})` (or wrap rerenders that mount them) and wrap timer advances or external store updates that trigger React updates in `act`. Keep Node as the default environment for store/lib tests.
- **Audio tests:** jsdom has no media playback, so `src/lib/music/engine.test.ts` injects a fake audio element factory and component/store tests mock `@/lib/music/engine` with `vi.hoisted`; keep pure engine paths directly covered and inject mock timing/listeners for playback stores.
- **Zustand test isolation:** `src/test/setup.ts` calls `vi.mock("zustand")`, loading `__mocks__/zustand.ts` so every store resets to `getInitialState()` after each test. Keep the default Vitest file isolation (do not set `isolate: false`, or cached setup modules skip reset hooks for later files) and do not add manual `beforeEach` resets for initial store state.
- **Coverage thresholds:** `vitest.config.ts` enforces global minimums (statements/lines 99%, branches 97.5%, functions 99%) whenever `pnpm test:coverage` or `pnpm check` runs. Aggregate thresholds are a regression floor, not a substitute for directly testing new code or behavior.
- **Behavior-focused tests:** Assert user-visible behavior and public contracts rather than implementation details. Cover new features and branches directly, and update tests alongside intentional behavior changes.
- **CI/CD:** `.github/workflows/ci.yml` runs `pnpm check` on PRs to `main`; `main.yml` runs `pnpm check`, deploys `dist/` to GitHub Pages on push to `main`, and smoke-tests the live URL.
