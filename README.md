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

- **Desktop shell** — Provides a desktop workspace with wallpaper, top bar, dock with persisted pinned/unpinned drag and context-menu reordering, configurable auto-hide, magnification, and icon size, a searchable Applications `CommandDialog` for every app, and window management that keeps windows above the dock when auto-hide is off, with a global Close All Windows / Reset Dock Order menu on the Applications button.
- **Calendar events** — Top-bar calendar shows a live clock, marks days with events according to the configured start of week and event-indicator settings, adds, edits, or deletes local all-day, timed, and multi-day events (up to 366 days) using configurable new-event default times, and imports `.ics` files (up to 1 MB, 10,000 lines, 1,000 events) while reporting rejected entries.
- **Control center** — Offers quick controls for network, appearance, audio, power, system status, and a single-instance Settings window.
- **Theme & OSD** — Supports light, dark, system, and automatic sunrise-to-sunset themes with night light, brightness, and configurable on-screen display visibility for setting changes, Music volume, and Now Playing.
- **Settings** — Opens the single-instance Settings window with a collapsible icon sidebar, Appearance controls (Light/Dark previews, automatic sunrise-to-sunset theme, built-in/system wallpapers, OPFS user wallpapers with upload/select/delete, fit modes, and slideshow controls), Dock controls (auto-hide, magnification, icon size, and preference reset), Date & Time controls (12/24-hour format, show-seconds switch, preset and validated custom date-fns date formats, and automatic or manually offset date/time), Calendar controls (Monday/Sunday week start, event indicators, all-day or timed new-event defaults with validated start/end times, imported ICS calendars grouped by source with individual removal, and confirmed clear-all event data), Display & Sound controls for brightness, Night Light strength/color temperature with live preview and scheduling, system volume, and Music player volume while Music is active, Network controls for Wi-Fi (shared with Control Center), simulated Bluetooth with an empty device state, and Airplane Mode, Power & Session controls for read-only battery status, Caffeine, 5/15/30/60 minute auto-lock, password change with old/new password verification, WebAuthn fingerprint enrollment, and account details with Lock now, and System controls for device details, wallpaper storage summary, and a password/fingerprint-confirmed full site reset that erases all app data and uploaded wallpapers before reloading to first-visit onboarding, and an About page with the app version from `package.json`, published GitHub release notes fetched from the Releases API with loading/empty/error states (notes may lag behind the deployed build until a release is published), the MIT project license, direct runtime and development libraries, and bundled resource credits in collapsible accordion sections.
- **Browser (KSE)** — Simulates a search browser with tabs, project pages, and offline error pages.
- **Browser extras** — Adds fake latency, an offline Snake game, and playful search actions.
- **Code** — Provides a virtual editor with file explorer, syntax highlighting, and integrated terminals.
- **Finder** — Provides a read-only file browser with per-window persisted location, history, selection, and grid/list view, sidebar shortcuts (including the empty read-only Trash under System and the dock Trash icon), a single-row toolbar with back/forward/up navigation, read-only badge, and location bar with `~`/relative/absolute path resolution and cross-folder suggestions, double-click or Enter opening into Viewer, and read-only warnings for write actions.
- **Viewer** — Opens files read-only in independent windows: PDFs render with pdf.js, Markdown uses the shared preview, and code/text files use the shared highlighted code block; Viewer windows stay unpinned in the dock.
- **Terminal** — Runs an interactive shell with persistent sessions, `cd` directory navigation, workspace and skill files, and a live audio spectrum TUI that pauses with clear feedback while Wi-Fi is offline.
- **Mail** — Simulates an inbox with search, message actions, and basic contact form; stays open offline in cached read-only mode with an Offline badge and disabled mailbox actions.
- **Library** — Keeps a personal reading journal with search, sorting, and book details, gated behind Wi-Fi with its own offline view.
- **Game Library** — Launcher-style view of a static curated Steam favorites catalog plus the built-in Pocket Arcade entry, with a cover rail and full-height featured hero artwork and metadata: Steam favorites hand off to `Open in Steam` and fall back to a Steam store page notice when Steam does not respond, while Pocket Arcade's `Play` action opens the full-window arcade (defaulting to native full screen when the Fullscreen API is available) with a main menu, a previewed game list, animated transitions, a settings page for windowed/full-screen mode and animations, exit controls, and four local keyboard-playable mini games (Brick Basher, Merge 2048, Minefield, and Memory Match) that take focus on launch and whenever full screen becomes active; gated behind Wi-Fi with its own offline view.
- **Music** — Plays global lofi music with live spectrum, queue controls, and system-wide Media Session controls; the compact centered top-bar tray shows the track title, a dot separator, and a live equalizer after the first Now Playing OSD from playback start finishes, and clicking it opens the now-playing card with full-height cover, metadata, transport, seek slider, and bottom actions.
- **Wi-Fi app gate** — Browser, Library, Game Library, and Music declare `needWifi` in the app catalog and show their own offline UI when Wi-Fi is off or disconnected; reconnecting restores their state.
- **Onboarding & session** — Guides first visits through creating a password, choosing Light/Dark or the automatic sunrise-to-sunset theme, setting time/date formats, seconds display, and time source, and optionally connecting Wi-Fi, then secures the desktop with a password lock screen, optional WebAuthn fingerprint unlock, password changes, configurable auto-lock, logout, and shutdown.
- **Crash isolation** — Isolates feature app, terminal pane, and desktop shell render errors with retry and recovery actions.
- **Pending** — Plans mobile support.

## Getting started

Requires Node.js 22 and pnpm 12.

```bash
pnpm install
pnpm dev
```

No environment variables are required.

## Scripts

| Script                              | Description                                       |
| ----------------------------------- | ------------------------------------------------- |
| `pnpm dev`                          | Start the Vite dev server                         |
| `pnpm build`                        | Type-check (`tsc -b`) and build to `dist/`        |
| `pnpm preview`                      | Preview the production build                      |
| `pnpm format` / `pnpm format:check` | Format / check formatting with Prettier           |
| `pnpm lint`                         | Run ESLint                                        |
| `pnpm test` / `pnpm test:watch`     | Run Vitest once / in watch mode                   |
| `pnpm test:coverage`                | Run Vitest with V8 coverage report and thresholds |
| `pnpm typecheck`                    | Type-check source files with `tsc -b`             |
| `pnpm check`                        | Format check, typecheck, lint, coverage, build    |

Good to know:

- `pnpm build` and `pnpm typecheck` both type-check with `tsc -b`; the build additionally emits `dist/`.
- `pnpm install` sets `core.hooksPath` to `.githooks`; the pre-commit hook runs `pnpm check`.
- Tests use Vitest in Node by default with global test APIs (`vitest.config.ts` sets `globals: true`); interactive DOM tests opt into jsdom per file and use `@testing-library/react` + `@testing-library/user-event`. Zustand stores reset automatically after each test.
- Coverage thresholds (statements/lines 99%, branches 97.5%, functions 99%) are enforced by `pnpm test:coverage`, `pnpm check`, and CI, excluding shadcn UI primitives and `src/main.tsx`.
- The bundled Music tracks in `public/music/` are selected from Open Lo-Fi (CC0); credits also appear in the Music UI and Settings → About.

Add shadcn components with `pnpm exec shadcn add <component>`. `components.json` also registers the `@reui` registry (`https://reui.io/r/{style}/{name}.json`) for components shadcn lacks, such as the ReUI time picker.

## Project structure

```text
src/
  components/        shared composite components
    theme-provider.tsx    shared ThemeProvider + context
    date-format-picker.tsx shared preset/custom date-fns format picker with validation + sample
    time-field.tsx        shared ReUI time picker (12/24-hour display, canonical HH:mm output)
    date-time-picker.tsx  shared calendar + time editor for manual date/time
    clock-preferences.tsx shared time format, show-seconds, and time source selectors
    theme-preview-card.tsx  shared Light/Dark desktop preview card
    app-icon.tsx          shared app-id to Lucide icon mapping
    wifi-signal-icon.tsx  shared Wi-Fi strength icon mapping
    battery-icon.tsx      shared battery level/charging icon mapping
    markdown-preview.tsx  shared sanitized Markdown renderer (project README + Code + Viewer)
    highlighted-code.tsx  shared Shiki-highlighted CodeBlock surface (Code + Viewer)
    highlighter.tsx       lazy Shiki highlighter for workspace languages
    terminal-surface.tsx  shared xterm surface (Terminal window + Code terminal panel)
    error-fallback.tsx    shared crash fallback with retry and optional action
    wifi-gate.tsx         shared needWifi gating logic with per-app offline fallback
    music/           shared music artwork, playback bars, seek/transport, media card, playback host
    ui/              shadcn/Base UI primitives (presentational, reusable)
  features/          feature UI, hooks, and local domain logic
    browser/         KSE fake browser: shell, pages (with integrated error page and offline view), search, project, shared components; lib/ (readme, snake), hooks/ (project README, synthetic load)
    code/            virtual IDE: explorer, tabs, highlighted file viewer, Markdown preview, terminal panel
    finder/          read-only file browser: sidebar, toolbar/location bar, grid/list content
    viewer/          read-only file viewer: pdf.js canvas, shared Markdown preview, shared code block
    dock/            dock rendering, items, app drawer, shared app context menu, visibility; lib/dock
    games/           launcher-style Steam favorites library with cover rail, full-height hero, built-in arcade mini games, and offline view
    library/         reading journal with shelf rail, catalog, covers, ratings, book detail, and offline view
    mail/            simulated inbox rail, list, reader, contact view, and contact form; lib/contact validation
    music/           track list, footer media player, queue sidebar, compact sheet panel, and offline view
    onboarding/      first-visit password, theme, date & time, and Wi-Fi onboarding flow
    osd/             unified setting-change and Now Playing OSD
    session/         lock, logout, shutdown, auto-lock, session actions host (screens, actions components)
    settings/        Collapsible Settings sidebar, Appearance page (theme previews, wallpapers, fit, slideshow, upload, delete), Date & Time page (12/24-hour format, show-seconds switch, preset/custom date format, automatic/manual date-time), Display & Sound page (brightness, Night Light, volume), Network page (Wi-Fi, Bluetooth, Airplane Mode), Power & Session page (battery, Caffeine, auto-lock, password change, fingerprint unlock, account and Lock now), System page (device, storage summary, password/fingerprint-confirmed full reset), and About page (version, GitHub release notes, MIT license, direct libraries, and resource credits)
    terminal/        lazy xterm.js easter egg
    theme/           night light, brightness
    top-bar/         top bar with status and control-center components (quick settings using the shared Wi-Fi panel)
    window-manager/  window layer, drag/resize/restore hooks; lib/resize-config
  hooks/             shared hooks (`use-mobile`, `use-xterm`, `use-theme`, `use-terminal-host`, `use-battery`, `use-fingerprint-support`, `use-wifi-connected`, `use-wallpaper-url`, `use-wallpaper-slideshow`, `use-night-light-schedule`, `use-schedule-state`, `use-countdown`, `use-clock`)
  layouts/           desktop shell composition and lazy app content registry
  lib/               framework-free domain logic shared across features and stores
    app-info.ts      Kyra OS name, version read from package.json, and MIT license metadata
    browser/         browser, projects
    code/            virtual workspace files and editor session helpers
    common/          date, initials, markdown, DOM, and OPFS helpers
    github/          GitHub Releases API helpers, validation, and in-memory cache
    http/            shared fetch helpers with timeout, abort, and typed errors
    games/           static Steam favorites catalog, validation, Steam URL helpers, and arcade game logic
    library/         reading list data and shelf/filter/sort helpers
    licenses/        project license, direct dependency credits, and bundled resource credits
    events/          calendar event schema, validation, sorting, date grouping, and ICS parser adapter
    filesystem/      read-only Linux-style virtual filesystem, path helpers, and static asset manifest
    mail/            platforms, seeded emails, folder/search helpers
    music/           CC0 track catalog, queue, volume, formatting, state, audio engine, Web Audio spectrum analyzer
    session/         password validation/hashing, auth proof verification, profile, session, WebAuthn fingerprint helpers
    skills/          skill data and generated JSON/YAML/Markdown files
    system/          network, theme, os clock, date-format validation, night light, schedules, solar, geolocation, site data reset
    terminal/        terminal shell
    wallpapers/      built-in/system catalog, fit modes, slideshow helpers, persisted state, storage summary, validation, and tracked OPFS storage helpers
    window/          apps, window geometry/layout
    utils.ts         shared `cn` helper
  store/             Zustand stores and persistence (`auth`, `settings`, `clock`, `windows`, `session`, `browser`, `editor`, `terminal`, `library`, `mail`, `events`, `music`, `music-playback`, `wallpapers`, `storage`)
  App.tsx            desktop/mobile gate
  main.tsx           entry, wraps `App` in `ThemeProvider`
  index.css          Tailwind v4 styles, theme tokens, default wallpaper variable
public/              wallpaper images, bundled music tracks, and static assets
```

## Troubleshooting

- **Pre-commit check fails on formatting**: run `pnpm format`.
- **App says mobile view unavailable**: open on a viewport at least 768px wide.
- **Stale git hooks**: run `pnpm prepare`.

## Contributing

1. Create a branch and make focused changes.
2. Run `pnpm check` (also enforced by CI on PRs to `main` and by the pre-commit hook).
3. Follow existing conventions and update `AGENTS.md` / `README.md` if behavior or setup changes.
4. Open a PR to `main`. Pushes to `main` deploy `dist/` to GitHub Pages via `.github/workflows/main.yml`.

## License

Released under the MIT License. See [LICENSE](LICENSE).
