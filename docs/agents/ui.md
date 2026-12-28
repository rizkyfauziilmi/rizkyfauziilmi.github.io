# UI & React Rules

Read this before React/UI, styling, design-system, or performance work.

## shadcn / Base UI Primitives

- Prefer shadcn components wherever possible: check `src/components/ui/**` first and compose existing primitives (`Field`, `Item`, `ScrollArea`, etc.) instead of hand-rolling markup. Only use raw HTML when no primitive fits or the markup is purely layout/content.
- `components.json` uses the `base-nova` style over `@base-ui/react`. Add primitives with `pnpm exec shadcn add <component>` (ask before adding dependencies). It also registers the `@reui` registry (`https://reui.io/r/{style}/{name}.json`) for components shadcn lacks, such as ReUI `TimePicker` (`src/components/ui/time-picker.tsx`, wrapped by `TimeField`).
- Use `Button`, `InputGroup`, `Input`, `Textarea`, `Select`, `Switch`, `ToggleGroup`, and existing `src/components/ui/*` primitives for interactive controls instead of styled raw HTML. Use single-select `ToggleGroup`/`ToggleGroupItem` for segmented choices (`TimeFormatPicker`, `TimeSourcePicker`, layout/fit pickers) instead of manual `Toggle` loops, and the shared `ShowSecondsSwitch` for the clock seconds toggle.
- Use structural/semantic primitives when they fit: `Table*` for tables, `Checkbox` for checkboxes, `Separator` for `<hr>`/dividers, `Label` for labels, `Field`/`FieldDescription`/`FieldError` for form hints/errors, `Tooltip*` for custom hover tooltips, `ScrollArea*` for styled scroll containers, and `Item*`/`Empty*`/`Alert*` for row/empty/notice patterns. Prefer `Card`, `Badge`, `Sidebar`, etc. over hand-rolled `div`/`section`/`aside`/`button` markup with duplicated Tailwind classes.
- Raw semantic HTML is still fine for layout/content wrappers, semantic landmarks, and integration mount points (terminal mount, motion frames) when it does not duplicate a primitive's styling or behavior.
- In Markdown/HTML renderers and render-prop components, map semantic tags/controls to primitives while preserving required DOM/test contracts (`Table` still renders a `<table>`, `Checkbox` still exposes its hidden `type="checkbox"` input).
- Before finishing UI work, audit touched and adjacent components for raw HTML duplicating an available primitive and migrate it. Add a missing generic primitive to `src/components/ui/` via the CLI only when a pattern repeats and no existing primitive can cover it through props, variants, or `className`.
- Follow official shadcn block patterns (for example `sidebar-09` for three-pane layouts) and adapt data into them instead of rewriting blocks from scratch.
- Put reusable or component-specific styles in `cva` variants on the primitive; use `className` for layout, positioning, or one-off state. Import `cn` from `@/lib/utils` in app/feature code; direct `cn` imports are limited to `src/components/ui/` primitives. Do not add `clsx` or `tailwind-merge`.
- Keep files roughly under 200–300 lines and avoid single-caller abstractions.

## React & Performance

- Call all hooks unconditionally at the top of a component/hook, before early returns or branches.
- Never subscribe to an entire Zustand store with `useStore()`. Select only the slices/actions needed; use `useShallow` from `zustand/react/shallow` for multi-field selectors; memoize derived collections/counts when inputs change independently.
- Keep render pure: do not read `window`, `matchMedia`, `document`, `localStorage`, or current time during render except guarded lazy state initializers or SSR-safe helpers. Track OS/browser state in effects and expose resolved values through context (for example `ThemeProvider`'s `resolvedTheme`); consumers must not recompute media queries in render.
- Do not define component renderers, plugin arrays, or large config maps inside render. Hoist static Markdown/UI mappings and plugins to module scope; memoize only dynamic parts with `useMemo`/`useCallback` and pass stable callbacks/resolvers to heavy children.
- Keep global/window/pointer/keyboard listener effects stable. Sync latest props/state into refs via an effect (never during render) instead of re-registering listeners on fast-changing state; use functional state updates that return the previous value when unchanged; always remove listeners and cancel timers/rAF on cleanup.
- Coalesce pointermove/resize/wheel gesture work with `requestAnimationFrame`; use `{ passive: true }` for non-blocking listeners; flush pending updates on pointerup/blur so the final gesture state is not lost.
- Use effects only for external synchronization; combine dependent initialization into one sequenced effect instead of duplicate effects. Guard async updates against abort/unmount/stale results and handle promise rejections explicitly.
- Prioritize real subscription, listener, and remount problems over cosmetic `useMemo`/`useCallback` churn. Keep performance changes behavior-preserving and avoid unrelated UI/API changes.

## Responsive Layout

- Window content uses container queries on the window root (`@container/<name>`), not viewport `useIsMobile`. `useIsMobile` belongs to the App shell, which shows the mobile-unavailable alert below 768px.
- Follow established container breakpoints per app (Mail swaps list/reader below `@xl/mail`; Library swaps catalog/detail below `@2xl/library`; Music uses compact layout below 640px via `useMusicCompactLayout`) rather than adding viewport checks.

## Documentation

- Document exported APIs (functions, hooks, stores, important types/constants) with concise English JSDoc.
- Use inline comments only for non-obvious logic, invariants, or "why"; skip generated `src/components/ui/**` and trivial JSX/styling/imports.
