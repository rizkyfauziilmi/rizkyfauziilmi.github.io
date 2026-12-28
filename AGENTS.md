# AGENTS.md

Personal portfolio presented as a desktop OS shell (React 19, TypeScript, Vite 8, Tailwind CSS 4, shadcn/Base UI). Client-only SPA with no backend or env vars; data persists in `localStorage` and OPFS. Node 22, pnpm 12.

## Commands

- `pnpm dev` — start the Vite dev server.
- `pnpm build` — type-check (`tsc -b`) and build to `dist/`.
- `pnpm typecheck` — type-check source files with `tsc -b`.
- `pnpm lint` — run ESLint.
- `pnpm format` / `pnpm format:check` — write / verify Prettier formatting.
- `pnpm test` — run the full Vitest suite once.
- `pnpm test src/App.test.tsx` — run one test file (do not pass `--`).
- `pnpm test:watch` — Vitest watch mode.
- `pnpm test:coverage` — tests with V8 coverage thresholds.
- `pnpm check` — full gate (`format:check`, `typecheck`, `lint`, `test:coverage`, `build`); enforced by pre-commit and CI.

## Architecture & Boundaries

- Dependency direction: `src/lib` (framework-free: no React, Zustand, or UI imports) → `src/store` (Zustand, acyclic) → `src/features` → `src/layouts` → `src/App.tsx`. Features must not import other features; share through `src/components`, `src/hooks`, `src/lib`, `src/store`, or coordinate in `src/layouts`.
- Imports use `@/*` for `src/*` everywhere, including tests. Naming: kebab-case files; PascalCase component exports (`App` is the only default export); `useX` hooks; camelCase helpers. Avoid barrel files unless needed to break an import cycle.
- Every window is independent: pass `windowId`; persisted view state lives in `sessions[windowId]` of the owning store, actions take `windowId` first, and sessions are removed on close/quit/reset. Never store per-window view state in flat shared fields.
- Use shadcn/Base UI components as much as possible: check `src/components/ui/**` before building any UI, compose existing primitives, and only fall back to raw HTML or custom markup when no primitive fits or the markup is purely layout/content. `src/components/ui/**` is managed by the shadcn CLI; add missing primitives with `pnpm exec shadcn add <component>` after checking dependency impact. Do not hand-roll markup that duplicates an available primitive.
- Virtual skill files come from `src/lib/skills/skills.ts`; edit the source data, not serialized output.
- Enforce security and gating contracts at the store boundary, not only in disabled UI: auth proofs are verified inside the store, offline/Wi-Fi restrictions block mutations, and persistence/OPFS cleanup is coordinated during site reset.

## Safety & Permissions

Proceed without asking:

- Read repo files and run dev, format, lint, type-check, tests, coverage, and build.
- Implement the requested change and add or update tests and in-scope docs.

Ask first:

- Installing, removing, or upgrading dependencies, including packages pulled in by shadcn/dlx commands.
- Changing package scripts, lint/TypeScript/Vitest configs, CI workflows, or git hooks.
- Wide refactors, deleting or renaming files you did not create, or changing persisted-state keys, migrations, or data contracts outside the request.
- Destructive git operations. Never `git commit`, push, open a PR, create a tag, or publish unless explicitly asked.

## Definition of Done

- The requested change is implemented within scope; refactors preserve behavior.
- New behavior has tests, and bug fixes include regression tests; intentional behavior changes update existing assertions instead of leaving stale ones.
- `pnpm check` passes. Never weaken the gate: do not skip or exclude tests/source, lower coverage thresholds, or delete assertions to make it pass.
- Update docs in the same change set when behavior, structure, scripts, or dependencies change: agent rules here and in `docs/agents/`, and `README.md` for user-facing or setup changes.
- When dependencies or bundled resources change, update the license/credit catalog in `src/lib/licenses/catalog.ts` (tests enforce direct runtime/development dependency sync) so Settings → About stays accurate; keep dependencies compatible with the MIT project license and avoid AGPL packages.
- Bump `version` in `package.json` once per logical change set (see `docs/agents/workflow.md`). Do not create tags or publish.
- Report changed files and verification results; leave changes uncommitted unless asked.

## Progressive-Disclosure References

Read only the docs relevant to the task:

- [docs/agents/architecture.md](docs/agents/architecture.md) — read before changing stores, persistence, window/session lifecycle, auth verification, Wi-Fi/offline gating, crash isolation, or cross-app data flow.
- [docs/agents/domain-rules.md](docs/agents/domain-rules.md) — read before changing app-specific behavior: Music playback/queue, Browser, Mail/Library, Code/Terminal, Settings/wallpapers/license catalog, onboarding/lock.
- [docs/agents/ui.md](docs/agents/ui.md) — read before React/UI work: shadcn/Base UI primitives, styling, component structure, hooks, rendering/performance rules, and JSDoc expectations.
- [docs/agents/testing.md](docs/agents/testing.md) — read before writing or fixing tests: Vitest environments, jsdom helpers, mocks/fakes, Zustand isolation, and coverage.
- [docs/agents/workflow.md](docs/agents/workflow.md) — read before finalizing changes or preparing commits/PRs: version bumps, Conventional Commits, docs sync, and CI/deploy details.
