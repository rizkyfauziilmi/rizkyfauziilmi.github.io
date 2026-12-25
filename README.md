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

- **Desktop shell** — wallpaper, top bar, dock, draggable/resizable windows, edge snap, and desktop-only layout.
- **Control center** — Wi-Fi with signal strengths, synthetic latency, password challenges, click-to-disconnect, inline auto-connect toggle, and remembered unlocked networks; Bluetooth, airplane mode, night light, dark mode, caffeine, volume, brightness, calendar, workspace switcher, and battery.
- **Theme & OSD** — light/dark/system theme, night light, brightness dimming, and contextual setting OSD.
- **Browser (KSE)** — fake search engine with tabs, per-tab history, address bar, project pages with sanitized GitHub READMEs, theme/stack filters, and integrated error pages (404, blocked, offline).
- **Browser extras** — Wi-Fi latency page spinner, per-window page cache, offline error page Snake game behind a `Feeling bored?` button in the connection `Item` actions with animated reveal, `do a barrel roll`, and "I'm Feeling Lucky".
- **Code** — lazy VS Code–style virtual workspace for skills with file explorer, tabs, Shiki syntax highlighting (JSON, YAML, Markdown, TypeScript), sanitized Markdown README preview, and an integrated lazy terminal panel (`Ctrl+\`` or status bar toggle) with multiple terminal tabs, horizontal/vertical split panes, a status-bar terminal count badge, and remembered open state, terminal list, split pane sizes, and panel sizes across minimize/restore.
- **Terminal** — lazy xterm.js shell with fake filesystem, history, tab completion, persistent sessions, shared skill files (`ls`, `cat`, `skills`), `theme`/`open`/`exit` commands, and a full-screen `spectrum` audio visualizer TUI synced to Music.
- **Mail** — simulated inbox from GitHub, LinkedIn, and Instagram with folder rail, search, read/unread and star actions, account cards linking real profiles, and a contact view with WhatsApp plus a validated `mailto:` form and social links.
- **Library** — personal reading journal with shelf rail, searchable and sortable book catalog, grid/list layout toggle, cover fallbacks, synopsis, ratings, reviews, and per-window persisted shelf/search/sort/layout/selection state across minimize and reload.
- **Music** — system-wide lofi player with 10 bundled CC0 HoliznaCC0 tracks, searchable track list with auto-scroll to the active track, live audio spectrum visualization, global footer media player, toggleable right queue sidebar, shuffle/repeat with queue wrap-around, seek, and separate player volume; keeps playing when minimized/closed, pauses on lock, integrates with the top bar, control center media card, and Now Playing OSD, toggles all Music windows from the tray, and clears those surfaces on Exit Music.
- **Session** — lock screen with SHA-256 password, user chooser, logout, shutdown, 15-minute auto-lock, and persisted settings/theme/session.
- **Pending** — Finder app, workspace isolation, settings app, Bluetooth submenu, fingerprint unlock, mobile layout.

## Getting started

Requires Node.js 22 and pnpm 12.

```bash
pnpm install
pnpm dev
```

No environment variables are required.

## Scripts

| Script                             | Description                                       |
| ---------------------------------- | ------------------------------------------------- |
| `pnpm dev`                         | Start the Vite dev server                         |
| `pnpm build`                       | Type-check (`tsc -b`) and build to `dist/`        |
| `pnpm preview`                     | Preview the production build                      |
| `pnpm format` / `pnpm format:check` | Format / check formatting with Prettier          |
| `pnpm lint`                        | Run ESLint                                        |
| `pnpm test` / `pnpm test:watch`    | Run Vitest once / in watch mode                   |
| `pnpm test:coverage`               | Run Vitest with V8 coverage report and thresholds |
| `pnpm typecheck`                   | Run `tsc --noEmit` (root config only; see note)   |
| `pnpm check`                       | Format check, typecheck, lint, coverage, build    |

Good to know:

- `pnpm build` runs `tsc -b`, which is the real type-check against `src/`. The root `tsconfig.json` only holds project references, so `pnpm typecheck` checks no source files.
- `pnpm install` sets `core.hooksPath` to `.githooks`; the pre-commit hook runs `pnpm check`.
- Tests use Vitest in Node by default with global test APIs (`vitest.config.ts` sets `globals: true`); interactive DOM tests opt into jsdom per file and use `@testing-library/react` + `@testing-library/user-event`. Zustand stores reset automatically after each test.
- Coverage thresholds (statements/lines 99%, branches 97.5%, functions 99%) are enforced by `pnpm test:coverage`, `pnpm check`, and CI, excluding shadcn UI primitives and `src/main.tsx`.
- The bundled Music tracks in `public/music/` are HoliznaCC0 — *Public Domain Lofi* (CC0); credits also appear in the Music UI.

Add shadcn components with `pnpm dlx shadcn@latest add <component>`.

## Project structure

```text
src/
  components/        shared composite components
    theme-provider.tsx    shared ThemeProvider + context
    app-icon.tsx          shared app-id to Lucide icon mapping
    wifi-signal-icon.tsx  shared Wi-Fi strength icon mapping
    markdown-preview.tsx  shared sanitized Markdown renderer (project README + Code preview)
    terminal-surface.tsx  shared xterm surface (Terminal window + Code terminal panel)
    music/           shared music artwork, playback bars, seek/transport, media card, playback host
    ui/              shadcn/Base UI primitives (presentational, reusable)
  features/          feature UI, hooks, and local domain logic
    browser/         KSE fake browser: shell, pages (with integrated error page), search, project, shared components; lib/ (readme, snake), hooks/ (project README, synthetic load)
    code/            virtual IDE: explorer, tabs, highlighted file viewer, Markdown preview, Shiki highlighter, terminal panel
    dock/            dock rendering, items, visibility; lib/dock
    library/         reading journal with shelf rail, catalog, covers, ratings, and book detail
    mail/            simulated inbox rail, list, reader, contact view, and contact form; lib/contact validation
    music/           track list, footer media player, queue sidebar, and compact sheet panel
    osd/             unified setting-change and Now Playing OSD
    session/         lock, logout, shutdown, auto-lock, session actions host (screens, actions components)
    terminal/        lazy xterm.js easter egg
    theme/           night light, brightness
    top-bar/         top bar with status and control-center components (quick settings, Wi-Fi panel)
    window-manager/  window layer, drag/resize/restore hooks; lib/resize-config
  hooks/             shared hooks (`use-mobile`, `use-xterm`, `use-theme`, `use-terminal-host`)
  layouts/           desktop shell composition and lazy app content registry
  lib/               framework-free domain logic shared across features and stores
    browser/         browser, projects
    code/            virtual workspace files and editor session helpers
    common/          date, initials, markdown, DOM helpers
    library/         reading list data and shelf/filter/sort helpers
    mail/            platforms, seeded emails, folder/search helpers
    music/           CC0 track catalog, queue, volume, formatting, state, audio engine
    session/         password, profile, session
    skills/          skill data and generated JSON/YAML/Markdown files
    system/          network, theme
    terminal/        terminal shell
    window/          apps, window geometry/layout
    utils.ts         shared `cn` helper
  store/             Zustand stores and persistence (`settings`, `windows`, `session`, `browser`, `editor`, `terminal`, `library`, `mail`, `music`, `music-playback`, `storage`)
  App.tsx            desktop/mobile gate
  main.tsx           entry, wraps `App` in `ThemeProvider`
  index.css          Tailwind v4 styles, theme tokens, wallpaper variable
public/              wallpaper images, bundled music tracks, and static assets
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
