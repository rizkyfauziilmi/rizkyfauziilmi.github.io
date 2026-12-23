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
- If you need library best practices or API docs, use Context7 when available.
- Bump `version` in `package.json` once per logical change set, not per edit. Keep follow-up fixes and polish to the same feature under the existing bump (for example, all window-management tweaks stay `0.7.0`). Bump again only for a new distinct feature or fix batch. Follow SemVer: PATCH for fixes, chores, and docs; MINOR for backward-compatible features; MAJOR for breaking changes. Before 1.0.0, a breaking change may use MINOR. Use `pnpm pkg set version=<x.y.z>` (works with a dirty tree; `pnpm version` refuses one), then include the bump in the same commit. Do not create tags or publish from this repo.
- **Do not commit, push, or open a PR unless the user explicitly asks for it.** Leave changes uncommitted and report what changed.

## Conventions

- Imports use `@/*` alias to `src/` (configured in both `vite.config.ts` and tsconfig).
- Formatting: Prettier with no semicolons, double quotes, LF, 80 cols, `prettier-plugin-tailwindcss` (stylesheet `src/index.css`, class sorters `cn`, `cva`).
- `cn` comes from the `cn` package via `src/lib/utils.ts`; UI components import `cn` from `"cn"`. Do not introduce `clsx`/`tailwind-merge`.
- shadcn config in `components.json` uses style `base-nova`; primitives wrap `@base-ui/react`, not Radix. Add components with `pnpm dlx shadcn@latest add <component>`.
- Commit messages follow Conventional Commits (`feat(dashboard): ...`, `chore(ci): ...`).

## Architecture

- Single-page app, no router. Entry: `src/main.tsx` wraps `App` in `ThemeProvider`.
- `App` is desktop-only: below 768px (`useIsMobile`) it renders a "Mobile view is not available yet" alert. Default desktop view renders `TopBar`, a `WindowLayer` (`src/components/dashboard/windows/`, draggable/resizable windows backed by `src/store/windows.ts` with geometry helpers in `src/lib/window-geometry.ts`), and a bottom `Dock` (`src/components/dashboard/dock.tsx`, animated with `motion/react`, synced to window state, shows per-window status dots, hidden when it overlaps a window, and revealed when the pointer approaches its area) over a wallpaper (`--wallpaper` in `src/index.css` swaps `/orb-light.webp` and `/orb-dark.png` via `.light`/`.dark`). Dragging a window to a screen edge or corner shows a snap preview and snaps it to a half or quarter; dragging to the top edge maximizes it, and dragging a snapped window restores it under the cursor. Resizing a snapped window moves every snapped window along the dragged boundary line (across the gap and aligned on the same edge).
- `ThemeProvider` (`src/components/theme-provider.tsx`) toggles `.light`/`.dark` on `<html>`, persists to localStorage key `"theme"`, follows `prefers-color-scheme` in `system` mode, and binds plain `d` key (ignored in editable targets/modifier keys) to toggle theme.
- `src/components/ui/*` are generated shadcn primitives; put feature UI in `src/components/dashboard/`.
- Shared client state lives in zustand stores under `src/store/` (e.g. `settings.ts` for top-bar status icons, control center toggles, volume, and brightness).

## Tests

- Vitest with default node environment (no jsdom setup). Tests live in `src/**/*.test.{ts,tsx}`; use `react-dom/server` `renderToString` rather than DOM rendering unless you add an environment.

## Deploy

- GitHub Actions: `.github/workflows/ci.yml` runs `pnpm check` on PRs to `main`; `main.yml` reruns it and deploys `dist/` to GitHub Pages on push to `main` (only that branch), then smoke-tests the deployed URL.
