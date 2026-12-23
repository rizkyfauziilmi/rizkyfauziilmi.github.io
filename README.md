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
  - [x] Light/dark/system.
  - [x] Night light and brightness dimming.
- [x] 🔔 **OSD** — contextual feedback for setting changes.
- [x] 💻 **Terminal (easter egg)**
  - [x] Lazy-loaded xterm.js shell with fake filesystem, jokes, history, tab completion, profile-driven prompt/system info, and `theme` (light/dark), `open`, `exit` commands.
  - [x] Session survives minimize and reload; prompt and identity commands follow the active session user; cleaned up on window close, quit, and reset.
- [x] 🌐 **Browser (KSE — Kyra Search Engine)**
  - [x] Fake search engine at `https://www.kse.com`: home, `/search?q=&theme=&stack=` (comma-separated slug filters), project pages, and blocked page.
  - [x] Tabs with add/close/pin, per-tab history, reload, and address bar search/navigation; per-window sessions persist across reload.
  - [x] Declared-only page network: no iframes and no external page documents; unknown addresses land on KSE's blocked page. Try `do a barrel roll`.
  - [x] Six project pages with svgl tech-stack icons and the custom KSE logo mark, multi-select theme and stack filter comboboxes synced with comma-separated slug URL params, all-project search via empty query or the Search all button, project suggestions, and an "I'm Feeling Lucky" random project.
  - [x] Project pages fetch and render their GitHub README (react-markdown, GFM, sanitized), show clickable theme and tech-stack badges plus an Open in GitHub button, and fall back to built-in details when a README is unavailable.
  - [x] Search `snake` unlocks a simple KSE Snake game: wall wrap-around, self collision, growing food, score/best score, keyboard/WASD/on-screen controls, pause, and restart; stays playable while offline.
  - [x] Wi-Fi off shows KSE's offline error page (`ERR_INTERNET_DISCONNECTED`) while tabs and toolbar stay mounted; Wi-Fi auto-connects to the static `KyraNet` network when on. Wi-Fi changes apply on that tab's next reload or URL navigation, not live; each tab keeps its own loaded page across tab switches.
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
    browser/         KSE fake browser: shell, pages (with offline error), search, project, shared components
    dock/            dock rendering, items, visibility
    osd/             setting-change OSD
    session/         lock, logout, shutdown, auto-lock (screens, actions components)
    terminal/        lazy xterm.js easter egg
    theme/           theme provider, night light, brightness
    top-bar/         top bar with status and control-center components
    window-manager/  window layer, drag/resize/restore hooks
  hooks/             shared hooks (`use-mobile`)
  layouts/           desktop shell composition
  lib/               framework-free domain logic (apps, browser, dock, initials, network, profile, projects, readme, snake, terminal shell, window geometry/layout, session, theme, date)
  store/             Zustand stores and persistence (`settings`, `windows`, `session`, `browser`, `terminal`, `storage`)
  App.tsx            desktop/mobile gate
  main.tsx           entry, wraps `App` in `ThemeProvider`
  index.css          Tailwind v4 styles, theme tokens, wallpaper variable
public/              wallpaper images and static assets
```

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
