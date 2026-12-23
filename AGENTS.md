# AGENTS.md

Personal portfolio site: React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + shadcn/ui (Base UI). Node 22, pnpm 12.

## Commands

- `pnpm check` is the full gate: `format:check && typecheck && lint && test && build`. CI and deploy both run it.
- `pnpm test -- src/App.test.tsx` runs one test file (or `pnpm vitest run <file>`).
- `pnpm format` rewrites only `**/*.{ts,tsx}`; `pnpm format:check` fails CI on Prettier drift.
- Gotcha: `pnpm typecheck` (`tsc --noEmit` against root `tsconfig.json`) checks zero source files because the root config only holds project references. Real type-checking happens in `pnpm build` via `tsc -b`. Treat `pnpm build` as the typecheck.
- Git `prepare` sets `core.hooksPath .githooks`; pre-commit runs `pnpm check`.

## Agent Rules

- Update `AGENTS.md` in the same change if it becomes stale.
- Update `README.md` in the same change if features, scripts, setup, structure, or dependencies change. Keep the README feature list short; details belong here.
- Use Context7 for library best practices or API docs when available.
- Bump `version` in `package.json` once per logical change set, not per edit. Keep follow-up fixes and polish under the existing bump. Follow SemVer: PATCH for fixes/docs/chores, MINOR for backward-compatible features or pre-1.0 breaking changes, MAJOR for breaking changes. Use `pnpm pkg set version=<x.y.z>` (works on a dirty tree; `pnpm version` refuses one) and include the bump in the same commit. Do not create tags or publish from this repo.
- **Do not commit, push, or open a PR unless the user explicitly asks.** Leave changes uncommitted and report what changed.
- Keep refactors behavior-preserving: move code in small steps, update imports/tests, and run `pnpm check`. Do not change UI/API contracts or add features during cleanup unless fixing a clear bug.

## Conventions

- Imports use `@/*` alias to `src/` (configured in `vite.config.ts` and tsconfig). Use `@/` for all internal imports, including tests.
- File names use kebab-case. React components export PascalCase named exports (only `App` keeps the default export for `main.tsx`); hooks export `useX`; helpers export camelCase named functions. Avoid barrel files unless they prevent repeated deep imports without cycles.
- Keep dependency direction one-way: `lib` -> no app imports; `store` -> `lib` (keep stores acyclic); `features` -> `lib`, `store`, `components/ui`; `layouts` -> `features`; `App` -> `layouts`, `components/ui`, shared hooks.
- Put pure helpers, formatters, parsers, validators, constants, and domain math in `src/lib/<domain>.ts`. Do not put React or Zustand state in `lib`.
- Formatting: Prettier with no semicolons, double quotes, LF, 80 cols, `prettier-plugin-tailwindcss` (stylesheet `src/index.css`, class sorters `cn`, `cva`).
- `cn` comes from the `cn` package via `src/lib/utils.ts`; UI components import `cn` from `"cn"`. Do not introduce `clsx`/`tailwind-merge`.
- shadcn config in `components.json` uses style `base-nova`; primitives wrap `@base-ui/react`, not Radix. Add components with `pnpm dlx shadcn@latest add <component>`.
- Use shadcn primitives from `src/components/ui/` for interactive controls (`Button`, `InputGroup`, `Input`, `Textarea`, etc.) instead of styled raw `<button>`, `<input>`, or `<textarea>`. Put custom styling in `cva` variants on the primitive (for example `glass` on `Button`/`InputGroup`, `windowControl` on `Button`).
- Move reusable or component-specific styles into `cva` variants on the shadcn primitive (`Button`, `Card`, `PopoverContent`, `Item`, etc.) instead of feature-local `className` blocks. Keep `className` only for layout, positioning, or one-off state.
- Commit messages follow Conventional Commits (`feat(dashboard): ...`, `chore(ci): ...`).
- Keep components under roughly 200-300 lines; split by responsibility before adding another concern. Do not add generic abstractions used by only one caller.

## Structure

- `src/lib/`: framework-free helpers and domain logic:
  - `apps.ts`: dock apps and Lucide icons.
  - `browser.ts`: KSE URL resolution, searching/ranking, filtering, highlighting, titles, barrel-roll detection; parses/canonicalizes comma-separated kebab-case `theme`/`stack` slug params via maps in `projects.ts` (drop invalid/duplicate values) and blocks everything else.
  - `projects.ts`: KSE site registry (`PROJECT_SITES` from real repos with themes/stacks, `SITES`, `SUGGESTED_QUERIES` covering every project).
  - `readme.ts`: raw GitHub README URLs, fetch, relative URL rewriting, heading anchors, unsafe-scheme rejection.
  - `snake.ts`: Snake grid/step/wrap/collision/food logic.
  - `network.ts`: Wi-Fi catalog, latency, strength icons, password challenge verification. `WIFI_NETWORKS` entries have `id`, `name`, `latencyMs`, `strength` 1-3, optional `passwordHash` with inline answer comment, optional `challenge` `{ prompt }`; default `kyranet`/`KyraNet`. Exports `getWifiNetwork`, `getWifiLatency`, `getWifiSignalIcon` (`WifiLow`/`WifiHigh`/`Wifi`; no dot-only `WifiZero`; disconnected uses `WifiOff`), `isWifiPassword` (trim + lowercase through shared `password.ts`), and `canConnectWifi` (open or saved in `unlockedWifiIds`).
  - `password.ts`: shared Web Crypto SHA-256 `isPasswordHash`; used by Wi-Fi and lock screen.
  - `profile.ts`: `USER` identity/role/avatar/lock-screen hash/hint, `MACHINE` hostname/OS/codename/kernel/architecture/shell/prompt/home, and `getDeviceName()`. `MACHINE.codename` follows `getDeviceName()`; `kernel`/`architecture` use browser hints with made-up fallbacks.
  - `session.ts`: auto-lock timing/activity storage, shutdown, and `isLockScreenPassword` wrapper over `isPasswordHash`.
  - Other helpers: `date.ts`, `dock.ts`, `initials.ts`, `terminal-shell.ts`, `theme.ts`, `window-geometry.ts`, `window-layout.ts`, `utils.ts`.
- `src/components/ui/`: shadcn/Base UI primitives only; presentational and reusable.
- `src/features/<feature>/components/`: feature UI. Browser groups into `shell/` (app, tabs, toolbar), `pages/` (home, search, project site, integrated `ErrorPage` with `not-found`/`blocked`/`offline` variants configured in `ERROR_PAGE_CONTENT`), `search/` (form, filters, results, suggestions, Snake), `project/` (README, metadata badges/icons), `shared/` (KSE logo, site mark). Session groups into `screens/` (lock, logout, shutdown, overlay) and `actions/` (session actions overlay, shutdown controls). Top bar has `top-bar.tsx` with `status/` and `control-center/`.
- `src/features/<feature>/hooks/`: feature state/effects and gesture hooks; keep JSX out of hooks (`terminal/hooks/use-xterm.ts`).
- `src/layouts/`: page/desktop shell composition (`desktop-layout.tsx`).
- `src/hooks/`: small shared hooks (`use-mobile.ts`).
- `src/store/`: shared Zustand state (`settings`, `windows`, `session`, `browser`, `terminal`, `storage`).

## Architecture

### Desktop shell & windows

- Single-page app, no router. `src/main.tsx` wraps `App` in `ThemeProvider`.
- `App` is desktop-only: below 768px (`useIsMobile`) it renders a "Mobile view is not available yet" alert. Desktop renders `DesktopLayout`: `TopBar`, `WindowLayer`, and bottom `Dock` over a wallpaper (`--wallpaper` in `src/index.css` swaps `/orb-light.webp` and `/orb-dark.png` via `.light`/`.dark`).
- `WindowLayer` renders draggable/resizable windows backed by `src/store/windows.ts` with geometry helpers in `window-geometry.ts` and tiling in `window-layout.ts`. Drag to a screen edge/corner shows a snap preview and snaps to half/quarter; top edge maximizes; dragging a snapped window restores it under the cursor. Resizing a snapped window moves neighboring snapped windows along the dragged boundary.
- `Dock` is animated with `motion/react`, synced to window state, shows per-window status dots, hides when overlapping a window, and reveals when the pointer approaches.

### Theme, control center & OSD

- `ThemeProvider` toggles `.light`/`.dark` on `<html>`, persists to localStorage key `"theme"`, and follows `prefers-color-scheme` in `system` mode. Theme helpers live in `src/lib/theme.ts`.
- `NightLight` fades a pointer-events-none warm overlay over `DesktopLayout` when `nightLight` is on (`strength` clamped 0-100, default 80). `Brightness` adds a black dim layer above it whose opacity scales inversely with brightness (max dim 0.75 at 0).
- `SettingOsd` subscribes to `useSettingsStore.subscribe` and theme context, showing a top-center contextual card (icon + title + state/percent) for 1.8s. Wi-Fi reports connected network or disconnected-from network; airplane mode changes take precedence over the wifi/bluetooth changes they cause.
- Control center Wi-Fi tile has a separate chevron `Collapsible` trigger listing `WIFI_NETWORKS` with an inline `Auto-connect` toggle row. Selecting a network connects immediately when open or already unlocked; locked networks without saved unlock open an inline password form showing the hint below the network name (placeholder `Password`) verified by `isWifiPassword`. Selecting the active row disconnects. Rows show strength icon, name, and lock/check; UI copy is English.

### Stores & persistence

- Zustand stores use `persist` with `localStorage` (memory fallback in tests). Transient fields are excluded; fresh sessions default to the lock screen; `shutdown` persists as `lock` so reload returns to lock. Theme persists separately under `"theme"`.
- `settings.ts`: toggles (`wifi`, `bluetooth`, `airplane`, `nightLight`, `caffeine`), volumes/brightness, persisted `wifiNetworkId` (default `KyraNet`), persisted `unlockedWifiIds` (default `[]`), persisted `wifiAutoConnect` (default false), persisted `lastWifiNetworkId` (default null), and `fingerprintEnabled` (default false). `connectWifi` sets `wifi: true`, validates network exists, updates `lastWifiNetworkId`, and remembers locked network IDs in `unlockedWifiIds` (IDs only, no passwords). Toggling Wi-Fi on with `wifiAutoConnect` on picks `lastWifiNetworkId` if allowed, else the first allowed network; otherwise it sets `wifiNetworkId: null`. Toggling Wi-Fi off clears `wifiNetworkId`; disconnect only clears `wifiNetworkId`. Enabling airplane mode turns off wifi/bluetooth, clears `wifiNetworkId`, and does not restore them; wifi/bluetooth remain independently togglable while airplane mode is on. Device settings and unlocked networks persist across lock/logout/shutdown.
- `windows.ts`: window layout, z-order, bounds; creates browser session with one home tab when opening browser; removes terminal/browser sessions on window close; resets all on quit/shutdown/reset.
- `browser.ts`: persisted `sessions` keyed by window id (tabs, pinned state, active tab, per-tab history capped at 50) under `"browser"`, cleared on close/quit/reset. Transient `loads` per tab (`{ networkId, revision }`) and per-window `visitedPages` cache (not persisted).
- `terminal.ts`: persisted per-window terminal sessions under `localStorage`, removed on close/quit/reset; resets if active username changes.
- `session.ts`: lock/logout/shutdown state and active user. Profile UI uses `USER.displayName`/`USER.role`, session screens use `USER`, avatar initials via `getInitials(name)`, session actions handle uses `USER.username@MACHINE.hostname`.

### Browser (KSE)

- Lazy-loaded. `DesktopLayout` renders `BrowserApp` (`src/features/browser/components/shell/browser-app.tsx`), which connects to `useBrowserStore` and ensures a session; `BrowserWorkspace` renders from an explicit session prop.
- Serves only declared local React pages; never iframes, anchors, or external page documents. `https://www.kse.com` (alias `kse.com`) routes `/` (home), `/search?q=&theme=&stack=` (search), `/blocked?url=` (boundary page); listed hosts `https://{nida,terasandi,gambling-blocker,simba,quran-api,kyraos}.kse.com` serve project pages. Unknown paths on declared KSE hosts resolve to `not-found` (404) keeping the attempted URL; `/blocked?url=` with an internal URL resolves to that internal page (404 for unknown paths, recursion capped at 5). Unknown hosts/schemes/ports/credentials resolve to blocked page showing attempted URL.
- Project pages (`project-site-page.tsx`) fetch README via `fetchProjectReadme` (raw.githubusercontent.com `HEAD/README.md`), show shadcn `Spinner` while loading, render with `react-markdown` + `remark-gfm` + `rehype-raw` + `rehype-sanitize` (`project-readme.tsx` rewrites relative URLs to raw GitHub assets, hash links scroll to slugified heading ids, external links route through `onNavigate` to blocked page, README images allowed). Show clickable theme/stack badges via `ProjectMetaStrip` (open `/search?theme=` or `/search?stack=`), `Open in GitHub` button with svgl icon, fallback `ProjectSiteDetails` when README missing/empty/fails. README fetch/images are the only external data requests; rendered READMEs still contain no `<iframe>` or anchors. Tech-stack badges use svgl icons (`@ridemountainpig/svgl-react`, Lucide fallbacks).
- Fake desktop online only when Wi-Fi is on and `wifiNetworkId` is set. `BrowserApp` derives connected network id and passes it to `BrowserWorkspace`. Per-tab `loads` snapshot captures network/revision on initial/session load, URL/history change, reload, and new tab; toggling Wi-Fi, switching networks, or switching tabs alone never swaps a loaded page.
- Online page loads show centered spinner for snapshot network's `latencyMs` (`useSyntheticLoad`; skipped offline) unless URL is in that window's transient `visitedPages` cache (`markPageVisited` after delay completes, cap 200 URLs/window, cleared with window/session and `reset`). Offline tab renders `ErrorPage` (`kind="offline"`) with `ERR_INTERNET_DISCONNECTED` while tabs/toolbar stay mounted until reload/navigation. `ErrorPage` (`pages/error-page.tsx`) is the shared shell for `not-found`, `blocked`, and `offline`; add new error kinds to `ERROR_PAGE_CONTENT` and the props union.
- Empty search or home Search all lists all six indexed projects; search can filter theme/stack with shadcn multiple-selection `Combobox` (selected chips, removable options, stack icons) stored in comma-separated `theme`/`stack` URL params; changes replace current history entry and manual/filter URLs resolve canonically. Try suggestions cover all six projects. KSE brand renders transparent `public/kse-logo.png` via `kse-logo.tsx` and navigates home.
- Chrome (`browser-tab-strip.tsx`, `browser-toolbar.tsx`): tabs with add/close/pin (pinned group left; pinned and last tab unclosable; closing active activates neighbor), per-tab back/forward (limit 50), reload (remounts page via nonce), home, address bar (URL-like navigates/blocks, plain text searches); tab/address/focus scroll state is UI-local.
- Exact search `snake` renders `SnakeGame` (`search/snake-game.tsx`): score/best score, arrow/WASD/on-screen controls, pause, restart, wall wrap-around, self-collision, growing food; requires a network connection like other pages and is not persistent. Search page spins once for `do a barrel roll` via `motion/react` unless reduced motion preferred; "I'm Feeling Lucky" with empty query opens a random public project. Search rows and site links are shadcn buttons, not anchors.
- SSR tests render `BrowserWorkspace` with explicit sessions because zustand SSR snapshot returns initial state; assert HTML has no `<iframe` or anchors.

### Terminal

- Lazy-loaded easter egg. `DesktopLayout` passes `renderApp` to `WindowLayer`; `AppWindow` renders provided children full-bleed while other apps keep their placeholder. `src/features/terminal/` mounts xterm.js (`@xterm/xterm` + `@xterm/addon-fit`) in `use-xterm.ts`, fits with `ResizeObserver`, syncs theme colors from CSS variables via `MutationObserver`, and delegates input to pure shell in `src/lib/terminal-shell.ts`.
- Shell supports line editor, history, tab completion, fake filesystem, and commands `theme` (`light`/`dark` only), `open`, `exit`. Prompt/hostname/home/OS/kernel/arch/codename/shell/branding come from `MACHINE`; `whoami`, `pwd`, `neofetch`, and `sudo` errors use active session user's `USER.username` (`getUser(activeUserId)` from `src/store/session.ts`).
- Transcript/state persist in `localStorage` and survive minimize/reload through `src/store/terminal.ts` (replayed on remount, removed on close/quit/reset; resets when active username changes). Keep portfolio content in dedicated apps; terminal stays an easter egg.

### Session

- `src/features/session/`: control center Settings and Session options button open a full-screen overlay with Lock/Logout/Shutdown cards (Esc/L/O/S shortcuts). Lock triggers `lock`; Logout/Shutdown arm inline button confirmation (second click runs; clicking the other swaps armed action); `logout`/`shutdown` reset windows; `chooseUser` shows chooser without resetting windows.
- Icon-only `ShutdownButton` on lock and logout/choose-user screens uses shadcn `AlertDialog` `ShutdownDialog`. Lock and logout screens render full-screen glass blur overlay immediately with no outer opacity fade (only inner content animates), avoiding desktop flash during transitions/persisted reload.
- `LockScreen` shows active user's avatar/name/role and device label from `getDeviceName()` (`navigator.userAgentData.platform` / `navigator.platform` fallback); password validates against `USER.lockScreen.passwordHash` via Web Crypto SHA-256 (`isPasswordHash`) and shows `USER.lockScreen.hint`; `chooseUser` returns to logout screen without logging out/resetting windows. Fingerprint unlock disabled until `fingerprintEnabled` true; while false lock screen explains it is not active.
- `LogoutScreen` renders shadcn `Item` user choices; selecting sets `activeUserId` and opens lock screen. Inactivity `AUTO_LOCK_MS` (15 minutes) auto-locks via `useAutoLock` in `DesktopLayout` unless `caffeine` is on (manual lock still works; disabling caffeine restarts timer from now). Last activity persists in localStorage (`auto-lock-activity`) so reloads/closed tabs expire; unlock resets it. Shutdown attempts `window.close()` and falls back to `about:blank`.

## Tests

- Vitest with default node environment (no jsdom setup). Tests live in `src/**/*.test.{ts,tsx}`; use `react-dom/server` `renderToString` rather than DOM rendering unless you add an environment.

## Deploy

- GitHub Actions: `.github/workflows/ci.yml` runs `pnpm check` on PRs to `main`; `main.yml` reruns it and deploys `dist/` to GitHub Pages on push to `main` (only that branch), then smoke-tests the deployed URL.
