<h1 align="center">Rizky Fauzi Ilmi - Portfolio</h1>

<p align="center">
  Personal portfolio presented as a desktop-style OS shell: draggable windows, dock, top bar, and session screens.
</p>

<p align="center">
  <img src="docs/preview.png" alt="Desktop preview" width="800" />
</p>

<p align="center">
  <a href="https://rizkyfauziilmi.github.io">Live demo</a>
  ·
  Built with React 19, TypeScript, Vite 8, Tailwind CSS 4, and shadcn/ui (Base UI).
</p>
<p align="center">
  <a href="https://github.com/rizkyfauziilmi/rizkyfauziilmi.github.io/actions/workflows/ci.yml">
    <img src="https://github.com/rizkyfauziilmi/rizkyfauziilmi.github.io/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <a href="https://github.com/rizkyfauziilmi/rizkyfauziilmi.github.io/actions/workflows/main.yml">
    <img src="https://github.com/rizkyfauziilmi/rizkyfauziilmi.github.io/actions/workflows/main.yml/badge.svg" alt="Deploy to GitHub Pages" />
  </a>
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/pnpm-12-f69220?logo=pnpm&logoColor=white" alt="pnpm 12" />
  <img src="https://img.shields.io/badge/Node.js-22-5fa04e?logo=nodedotjs&logoColor=white" alt="Node.js 22" />
</p>

## Table of Contents

- [Features](#features)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Architecture & conventions](#architecture--conventions)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

- [x] 🖥️ **Desktop shell**
  - [x] Wallpaper, top bar, dock, window layer.
  - [x] Desktop-only; unavailable notice below 768px.
- [x] 🪟 **Window management**
  - [x] Drag, resize, minimize, maximize, close.
  - [x] Snap to halves/quarters; resizing snapped windows moves neighbours.
- [x] 🧲 **Dock** — reflects open windows, hides when overlapping.
- [x] 🎛️ **Control center**
  - [x] Calendar, workspace buttons, battery status.
  - [x] Wi-Fi, Bluetooth, airplane, night light, dark mode, caffeine toggles.
  - [x] Volume and brightness sliders.
- [x] 🎨 **Theme**
  - [x] Light/dark/system (`d` key).
  - [x] Night light and brightness dimming.
- [x] 🔔 **OSD** — contextual feedback for setting changes.
- [x] 💻 **Terminal (easter egg)**
  - [x] Lazy-loaded xterm.js shell with fake filesystem, jokes, history, tab completion, profile-driven prompt/system info, and `theme` (light/dark), `open`, `exit` commands.
  - [x] Session survives minimize; prompt and identity commands follow the active session user; cleaned up on window close, quit, and reset.
- [x] 🔒 **Session**
  - [x] Lock (profile SHA-256 password hash + hint), logout/user chooser, shutdown.
  - [x] Profile-driven control center identity, avatar, and role.
  - [x] 15-minute auto-lock; settings, theme, and session persist.
- [ ] 🚧 **Pending**
  - [ ] Workspace isolation, settings app, real app content.
  - [ ] Wi-Fi/Bluetooth submenus, fingerprint unlock, real device control, mobile layout.

## Getting started

Requires Node.js 22 and pnpm 12.

```bash
pnpm install
pnpm dev
```

No environment variables are required.

## Scripts

| Script                             | Description                                      |
| ---------------------------------- | ------------------------------------------------ |
| `pnpm dev`                         | Start the Vite dev server                        |
| `pnpm build`                       | Type-check (`tsc -b`) and build to `dist/`       |
| `pnpm preview`                     | Preview the production build                     |
| `pnpm format` / `pnpm format:check` | Format / check formatting with Prettier         |
| `pnpm lint`                        | Run ESLint                                       |
| `pnpm test` / `pnpm test:watch`    | Run Vitest once / in watch mode                  |
| `pnpm typecheck`                   | Run `tsc --noEmit` (root config only; see note)  |
| `pnpm check`                       | Format check, typecheck, lint, test, and build   |

Notes:

- `pnpm build` runs `tsc -b`, which is the real type-check against `src/`. The root `tsconfig.json` only holds project references, so `pnpm typecheck` checks no source files.
- `pnpm install` sets `core.hooksPath` to `.githooks`; the pre-commit hook runs `pnpm check`.
- Tests use Vitest with `react-dom/server` (`renderToString`) in node; there is no jsdom setup.

Add shadcn components with `pnpm dlx shadcn@latest add <component>`.

## Project structure

```text
src/
  components/ui/     shadcn/Base UI primitives (presentational, reusable)
  features/          feature UI and hooks
    dock/            dock rendering, items, visibility
    osd/             setting-change OSD
    session/         lock, logout, shutdown, auto-lock
    terminal/        lazy xterm.js easter egg
    theme/           theme provider, night light, brightness
    top-bar/         calendar, workspace switcher, control center, battery
    window-manager/  window layer, drag/resize/restore hooks
  hooks/             shared hooks (`use-mobile`)
  layouts/           desktop shell composition
  lib/               framework-free domain logic (apps, dock, initials, profile, terminal shell, window geometry/layout, session, theme, date)
  store/             Zustand stores and persistence (`settings`, `windows`, `session`, `terminal`, `storage`)
  App.tsx            desktop/mobile gate
  main.tsx           entry, wraps `App` in `ThemeProvider`
  index.css          Tailwind v4 styles, theme tokens, wallpaper variable
public/              wallpaper images and static assets
```

## Architecture & conventions

- Single-page app, no router. `DesktopLayout` composes `TopBar`, `WindowLayer`, `Dock`, session overlay, theme overlays, and `SettingOsd`.
- Terminal is a lazy-loaded `xterm.js` easter egg (`@xterm/xterm`, `@xterm/addon-fit`, Geist Mono). The fake shell lives in `src/lib/terminal-shell.ts`; per-window sessions are non-persisted and cleaned up when windows close. `src/lib/profile.ts` is the single source for `USER` and `MACHINE`, used by the terminal prompt/system info, control center identity, session screens, and lock-screen SHA-256 password check. `MACHINE.codename` follows `getDeviceName()`, and `MACHINE.kernel`/`architecture` read browser platform/user-agent hints with made-up fallbacks (`kyra-kernel 1.0`, `x86_64`). Avatar initials are generated from the profile name by `getInitials` in `src/lib/initials.ts`.
- State lives in Zustand stores under `src/store/` with `persist` to `localStorage` (memory fallback in tests). Theme persists separately under the `theme` key.
- Dependency direction: `lib` → no app imports; `store` → `lib`; `features` → `lib`, `store`, `components/ui`; `layouts` → `features`; `App` → `layouts`, `components/ui`, shared hooks.
- Path alias `@/*` maps to `src/` in both Vite and TypeScript.
- Formatting: Prettier, no semicolons, double quotes, 80 columns, Tailwind class sorting.
- Conventions and deeper behavior notes live in `AGENTS.md`.

## Troubleshooting

- **Type errors not caught by `pnpm typecheck`**: run `pnpm build` (`tsc -b`) instead.
- **Pre-commit check fails on formatting**: run `pnpm format`.
- **App says mobile view unavailable**: open on a viewport at least 768px wide.
- **Stale git hooks**: run `pnpm prepare`.

## Contributing

1. Create a branch and make focused changes.
2. Run `pnpm check` (also enforced by CI on PRs to `main` and by the pre-commit hook).
3. Follow existing conventions and update `AGENTS.md` / `README.md` if behavior or setup changes.
4. Open a PR to `main`. Pushes to `main` deploy `dist/` to GitHub Pages via `.github/workflows/main.yml`.

## License

No license file is present in this repository. All rights reserved unless the maintainer adds one.
