# Workflow

Read this before finalizing a change or preparing commits/PRs.

## Versioning

- Bump `version` in `package.json` once per logical change set/feature group, not per edit, follow-up fix, review tweak, or UI iteration. Before bumping, check `git diff`/`git log` for an existing uncommitted bump in the current group and reuse it.
- Use SemVer: `PATCH` for fixes, docs, and chores; `MINOR` for backward-compatible features or pre-1.0 breaking changes; `MAJOR` for breaking changes at 1.0+. Run `pnpm pkg set version=<x.y.z>` (works on a dirty tree) as part of the same change set. Do not create tags or publish.

## Scope & Refactoring

- Keep changes focused on the request; only edit files, docs, or configs needed for the task. Do not break existing structure, contracts, or conventions.
- Refactors must preserve behavior: move code in small steps, update imports/tests, and run `pnpm check`. Do not add features or change UI/API contracts during cleanup unless fixing a clear bug.
- Keep tests in sync: new features and behavior changes add/update tests, bug fixes include regression tests, and intentional behavior changes update affected assertions.
- Keep docs in sync: when features, behavior, structure, scripts, or dependencies change, update `AGENTS.md` / `docs/agents/` and `README.md` in the same change set. Keep the README feature list short; put technical agent guidance in docs.

## Commits & PRs

- Only commit, push, open a PR, create tags, or release when explicitly asked. Leave changes uncommitted and report what changed otherwise.
- Follow Conventional Commits: `<type>(<scope>): <subject>` with imperative, no trailing period (types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`). One commit = one logical unit; add a body when needed to explain why. Match the dominant commit language (English in this repo).
- PR titles align with Conventional Commits. PR descriptions include Summary, Changes, Testing, and Risk/Impact when relevant, plus related issues. Recommend labels rather than creating them unless asked.

## Gate, CI & Deploy

- `pnpm install` configures `.githooks` via `prepare`; the pre-commit hook runs `pnpm check`. CI runs `pnpm check` on PRs to `main`. Pushes to `main` run the gate, deploy `dist/` to GitHub Pages, and smoke-test the live URL.
- Do not skip, weaken, or bypass the gate to get a change through; run `pnpm check` before reporting completion. `pnpm check` covers format check, typecheck, lint, coverage, and build.
