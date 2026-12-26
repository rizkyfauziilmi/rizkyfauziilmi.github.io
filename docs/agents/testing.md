# Testing

Read this before adding or fixing tests.

## Environment & Setup

- Vitest uses `globals: true` and includes `src/**/*.test.{ts,tsx}`. Use `describe`, `it`, `expect`, `vi`, and hooks without importing from `vitest`.
- Node is the default environment; keep store and pure `lib` tests there. Guard `window`/`matchMedia` usage in initializers and effects so non-DOM tests stay SSR-safe.
- Opt into DOM tests per file with `// @vitest-environment jsdom`. Use `@testing-library/react` and `@testing-library/user-event`; assert user-visible behavior and public contracts, not raw DOM events or HTML string output.
- `src/test/setup.ts` loads jest-dom, runs Testing Library cleanup after each test, and polyfills browser APIs jsdom lacks. Flush Base UI ScrollArea microtasks and lazy/Suspense resources with `await act(async () => {})`, and wrap timer advances or external store updates that trigger React updates in `act`.
- Zustand isolation is automatic: setup mocks `zustand` using `__mocks__/zustand.ts` so every store resets to `getInitialState()` after each test. Keep Vitest file isolation on (never set `isolate: false` or cached setup skips reset hooks); do not add manual initial-state `beforeEach` resets.

## Domain Test Patterns

- Audio: jsdom has no media playback. `src/lib/music/engine.test.ts` injects a fake audio element factory; component/store tests mock `@/lib/music/engine` with `vi.hoisted`. Keep pure engine paths directly tested and inject fake timing/listeners for playback stores.
- Wallpapers/OPFS: jsdom lacks OPFS and object URLs. Stub `navigator.storage.getDirectory` in OPFS tests; mock `@/lib/wallpapers/opfs` with `vi.hoisted` in store/hook/UI tests; define `URL.createObjectURL`/`revokeObjectURL` spies to assert cleanup. Use fake timers for countdown/slideshow scheduling, rotation, and cleanup.
- Battery/WebAuthn: stub `navigator.getBattery` with event-dispatching fake managers. For fingerprint flows, stub `window.isSecureContext`, `PublicKeyCredential`, and `navigator.credentials`, or mock `@/lib/session/fingerprint` with `vi.hoisted` (including `useFingerprintSupport`). Auth/onboarding tests seed `useAuthStore` with a known SHA-256 hash, mock `verifyProof`/fingerprint where needed, and wrap async unlock/reset attempts in `act`; `DesktopLayout` tests seed `onboarded: true` to render the shell.
- Multi-window tests must cover independence and session cleanup (close, quit, reset) for per-window stores.

## Coverage & Expectations

- Every new feature/behavior needs direct tests, including edge and error cases; every bug fix needs a regression test. When intentional behavior changes, update affected assertions to the new contract instead of leaving stale ones.
- `pnpm test:coverage` and `pnpm check` enforce global thresholds from `vitest.config.ts`. Treat thresholds as a floor, not a substitute for direct coverage, and never lower thresholds, exclude source files, skip tests, or remove assertions to pass the gate.
- CI runs `pnpm check` on PRs to `main`; deployment runs the same gate before publishing.
