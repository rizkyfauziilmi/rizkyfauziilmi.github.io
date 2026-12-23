# AGENTS.md

Personal portfolio site: React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + shadcn/ui (Base UI). Node 22, pnpm 12.

## Commands

- `pnpm check` is the full gate: `format:check && typecheck && lint && test && build`. CI and deploy both run it.
- `pnpm test -- src/App.test.tsx` runs one test file (or `pnpm vitest run <file>`).
- `pnpm format` rewrites only `**/*.{ts,tsx}`; `pnpm format:check` fails CI on Prettier drift.
- Gotcha: `pnpm typecheck` (`tsc --noEmit` against root `tsconfig.json`) checks zero source files because the root config only holds project references. Real type-checking happens in `pnpm build` via `tsc -b`. Treat `pnpm build` as the typecheck; do not assume `pnpm typecheck` covers `src/`.
- Git `prepare` script sets `core.hooksPath .githooks`; pre-commit runs `pnpm check`.

## Agent Rules

- If a change makes this file stale, update `AGENTS.md` in the same change.
- If a change makes `README.md` stale (features, scripts, setup, structure, dependencies), update `README.md` in the same change.
- If you need library best practices or API docs, use Context7 when available.
- Bump `version` in `package.json` once per logical change set, not per edit. Keep follow-up fixes and polish to the same feature under the existing bump (for example, all window-management tweaks stay `0.7.0`). Bump again only for a new distinct feature or fix batch. Follow SemVer: PATCH for fixes, chores, and docs; MINOR for backward-compatible features; MAJOR for breaking changes. Before 1.0.0, a breaking change may use MINOR. Use `pnpm pkg set version=<x.y.z>` (works with a dirty tree; `pnpm version` refuses one), then include the bump in the same commit. Do not create tags or publish from this repo.
- **Do not commit, push, or open a PR unless the user explicitly asks for it.** Leave changes uncommitted and report what changed.

## Conventions

- Imports use `@/*` alias to `src/` (configured in both `vite.config.ts` and tsconfig). Use `@/` for all internal imports, including tests.
- File names use kebab-case; React components export PascalCase named exports (only `App` keeps a default export for `main.tsx`), hooks export `useX`, and helpers export camelCase named functions. Avoid barrel files unless they prevent repeated deep imports without cycles.
- Keep dependency direction one-way: `lib` -> no app imports; `store` -> `lib` (stores may coordinate, but keep imports acyclic); `features` -> `lib`, `store`, `components/ui`; `layouts` -> `features`; `App` -> `layouts`, `components/ui`, shared hooks. Do not create circular imports between features, stores, or lib helpers.
- Put pure helpers, formatters, parsers, validators, constants, and domain math in `src/lib/<domain>.ts`. Do not put React or Zustand state in `lib`.
- Formatting: Prettier with no semicolons, double quotes, LF, 80 cols, `prettier-plugin-tailwindcss` (stylesheet `src/index.css`, class sorters `cn`, `cva`).
- `cn` comes from the `cn` package via `src/lib/utils.ts`; UI components import `cn` from `"cn"`. Do not introduce `clsx`/`tailwind-merge`.
- shadcn config in `components.json` uses style `base-nova`; primitives wrap `@base-ui/react`, not Radix. Add components with `pnpm dlx shadcn@latest add <component>`.
- Use shadcn primitives from `src/components/ui/` for interactive controls (`Button`, `InputGroup`, `Input`, `Textarea`, etc.) instead of styled raw `<button>`, `<input>`, or `<textarea>` elements. Put custom styling in `cva` variants on the primitive (for example `glass` on `Button`/`InputGroup`, `windowControl` on `Button`), not as feature-local raw-element classes.
- Move reusable or component-specific styles into `cva` variants on the shadcn primitive (`Button`, `Card`, `PopoverContent`, `Item`, etc.) instead of feature-local `className` blocks. Keep `className` only for layout, positioning, or one-off state; add a variant first when styling is reusable.
- Commit messages follow Conventional Commits (`feat(dashboard): ...`, `chore(ci): ...`).

## Structure

- `src/lib/`: framework-free helpers and domain logic (`apps.ts`, `date.ts`, `dock.ts`, `theme.ts`, `window-geometry.ts`, `window-layout.ts`, `utils.ts`).
- `src/components/ui/`: shadcn/Base UI primitives only; keep presentational and reusable.
- `src/features/<feature>/components/`: feature UI (`top-bar`, `dock`, `window-manager`, `theme`).
- `src/features/<feature>/hooks/`: feature state/effects and gesture hooks; keep JSX out of hooks.
- `src/layouts/`: page/desktop shell composition (`desktop-layout.tsx`).
- `src/hooks/`: small shared hooks used across features (`use-mobile.ts`).
- `src/store/`: shared client state (Zustand).
- Keep components under roughly 200-300 lines; split by responsibility before adding another concern. Do not add generic abstractions used by only one caller.

## Architecture

- Single-page app, no router. Entry: `src/main.tsx` wraps `App` in `ThemeProvider`.
- `App` is desktop-only: below 768px (`useIsMobile`) it renders a "Mobile view is not available yet" alert. Default desktop view renders `DesktopLayout` (`src/layouts/desktop-layout.tsx`): `TopBar` (`src/features/top-bar/`), a `WindowLayer` (`src/features/window-manager/components/window-layer.tsx`, draggable/resizable windows backed by `src/store/windows.ts` with geometry helpers in `src/lib/window-geometry.ts` and tiling math in `src/lib/window-layout.ts`), and a bottom `Dock` (`src/features/dock/components/dock.tsx`, animated with `motion/react`, synced to window state, shows per-window status dots, hidden when it overlaps a window, and revealed when the pointer approaches its area) over a wallpaper (`--wallpaper` in `src/index.css` swaps `/orb-light.webp` and `/orb-dark.png` via `.light`/`.dark`). Dragging a window to a screen edge or corner shows a snap preview and snaps it to a half or quarter; dragging to the top edge maximizes it, and dragging a snapped window restores it under the cursor. Resizing a snapped window moves every snapped window along the dragged boundary line (across the gap and aligned on the same edge).
- `ThemeProvider` (`src/features/theme/components/theme-provider.tsx`) toggles `.light`/`.dark` on `<html>`, persists to localStorage key `"theme"`, follows `prefers-color-scheme` in `system` mode, and binds plain `d` key (ignored in editable targets/modifier keys) to toggle theme. Theme helpers live in `src/lib/theme.ts`; context and hook are under `src/features/theme/`. `NightLight` (`night-light.tsx`) fades a pointer-events-none warm blend overlay over `DesktopLayout` when the `nightLight` setting is on; its optional `strength` prop is a clamped 0-100 percentage defaulting to 80. `Brightness` (`brightness.tsx`) adds a black dim layer above it whose opacity scales inversely with the clamped `brightness` setting (max dim 0.75 at 0). `SettingOsd` (`src/features/osd/components/setting-osd.tsx`) subscribes to `useSettingsStore.subscribe` and the theme context, showing a top-center contextual card (icon + title + state/percent) for 1.8s; airplane mode changes take precedence over the wifi/bluetooth changes they cause.
- `src/components/ui/*` are generated and locally extended shadcn primitives; feature UI belongs under `src/features/<feature>/components/`. Reusable component styling lives in primitive cva variants (for example `Button` glass/windowControl/shape/dock, `InputGroup` glass, `Card` bar/panel/dock, `PopoverContent` panel, `Item` interactive); use `className` only for layout or one-off state. Session lock uses `InputGroup variant="glass"` with `InputGroupInput`/`InputGroupButton`, and window controls use `Button variant="windowControl"`.
- Shared client state lives in zustand stores under `src/store/` (`settings.ts` for top-bar status icons, control center toggles, volume, brightness, and persisted `fingerprintEnabled` defaulting to false for future biometric unlock; device settings persist across lock/logout/shutdown, and enabling airplane mode turns off wifi and bluetooth without restoring them when disabled while wifi/bluetooth remain togglable independently while airplane mode stays on; `windows.ts` for window layout; `session.ts` for lock/logout/shutdown screen state and active user). Stores persist through zustand `persist` with `localStorage` (memory fallback in tests); transient window fields are excluded, fresh sessions default to the lock screen, and the `shutdown` screen is persisted as `lock` so reloading after shutdown returns to the lock screen. Theme still persists separately under the `theme` localStorage key.
- Session controls live in `src/features/session/`: control center shows Settings and Session options button that opens a full-screen overlay with Lock/Logout/Shutdown cards (Esc/L/O/S shortcuts); Lock triggers `lock`, Logout/Shutdown arm inline button confirmation (second click runs, clicking the other swaps which action is armed), `logout` and `shutdown` reset the window store, while `chooseUser` only shows the chooser without resetting windows. The icon-only `ShutdownButton` (lock screen and choose-user/logout screen) still uses the shadcn `AlertDialog` `ShutdownDialog`. Lock and logout screens show an icon-only `ShutdownButton` at bottom right; both render their full-screen glass blur overlay immediately with no outer opacity fade (only inner content animates), so desktop never flashes during screen transitions or persisted reload. Lock (`LockScreen`) shows the active user's avatar (`USER` in `src/lib/session.ts`), name `Rizky Fauzi Ilmi`, device label from Web API (`getDeviceName()` using `navigator.userAgentData.platform` / `navigator.platform` fallback), password input (hint shows `rizky0806`; Enter unlocks only with that password), plus Choose user (`chooseUser`, returns to logout screen without logging out or resetting windows). Fingerprint unlock is disabled until `fingerprintEnabled` is true; while false the lock screen explains fingerprint is not active yet. Logout (`LogoutScreen`) renders shadcn `Item` user choices; selecting a user sets `activeUserId` and opens the lock screen for that user. Inactivity for `AUTO_LOCK_MS` (15 minutes) auto-locks via `useAutoLock` in `DesktopLayout` unless the `caffeine` toggle is on (manual lock still works; turning caffeine off restarts the timer from now); last activity persists in localStorage (`auto-lock-activity`) so reloads and closed tabs still expire, and unlock resets it. Shutdown attempts `window.close()` and falls back to `about:blank`.
- Keep refactors behavior-preserving: move code in small steps, update all imports/tests, and run `pnpm check` (`format:check`, `typecheck`, `lint`, `test`, `build`). `pnpm build` runs the real `tsc -b` type-check; `pnpm typecheck` is a no-op against the root references config. Do not change UI/API contracts or add features during cleanup unless fixing a clear bug.

## Tests

- Vitest with default node environment (no jsdom setup). Tests live in `src/**/*.test.{ts,tsx}`; use `react-dom/server` `renderToString` rather than DOM rendering unless you add an environment.

## Deploy

- GitHub Actions: `.github/workflows/ci.yml` runs `pnpm check` on PRs to `main`; `main.yml` reruns it and deploys `dist/` to GitHub Pages on push to `main` (only that branch), then smoke-tests the deployed URL.
