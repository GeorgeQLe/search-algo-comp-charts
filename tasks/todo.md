# Search Algorithm Visualizer — TODO

## Project hygiene

- [ ] Replace the boilerplate Vite README with a real project README (description, screenshot, how to run, algorithm list)
- [ ] Add a test framework (Vitest) and write unit tests for algorithm correctness (each algorithm finds the known shortest path on a small grid)
- [ ] Add CI via GitHub Actions: lint, typecheck, test, build
- [ ] Pin Node version (.nvmrc or engines field)
- [ ] Add `tasks/` to .gitignore if this file should stay local-only

## Bugs & correctness

- [ ] `GridCanvas` DPR handling resets `canvas.width` after scaling ctx, which discards the DPR scale — the second assignment on line 44 undoes the HiDPI adjustment from lines 34-41; rework to keep a single source of truth for dimensions
- [ ] `useCanvasRenderer` caches resolved CSS colors in a module-level singleton (`resolvedColors`), so a theme change or hot-reload won't pick up new values — add an invalidation mechanism or resolve per-render
- [ ] Floyd-Warshall runs an O(V^3) all-pairs algorithm to find a single-pair shortest path — add a guard or warning for grids larger than ~30x30 to prevent UI freeze
- [ ] `useAlgorithmRunner` runs algorithms synchronously on the main thread, which blocks the UI for expensive algorithms on large grids — move to a Web Worker or chunk with `requestIdleCallback`

## Features

- [ ] Add touch/pointer events to `GridCanvas` (currently mouse-only, broken on mobile/tablet)
- [ ] Drag-to-move start and end nodes on the grid
- [ ] Allow custom grid dimensions (currently fixed at whatever `createEmptyGrid` defaults to)
- [ ] Add weighted-edge painting mode so users can test Dijkstra/A* on varied terrains
- [ ] Export/import grid state as JSON so interesting mazes can be shared
- [ ] Add a "race mode" that shows a real-time wall clock alongside step count
- [ ] Show per-algorithm complexity info (time/space) in the comparison table, not just in metadata
- [ ] URL hash or query-param encoding for grid + algorithm selection (shareable links)

## Performance

- [ ] Throttle or debounce `ResizeObserver` callback in `GridCanvas` to avoid layout thrash during window resize
- [ ] Use `OffscreenCanvas` in a worker for rendering on large grids
- [ ] Memoize `panelStores` array identity in `App.tsx` — the current `useMemo` returns a new array reference every time `selectedAlgorithms` changes, which cascades re-renders even when the stores haven't changed

## Code quality

- [ ] Extract keyboard shortcut handler from `App.tsx` into a dedicated `useKeyboardShortcuts` hook
- [ ] Add barrel exports (`index.ts`) for `components/`, `hooks/`, `stores/`, and `types/` directories
- [ ] Consolidate the color definitions — they're duplicated across `index.css` (CSS vars) and `use-canvas-renderer.ts` (FALLBACK_COLORS)
- [ ] Add JSDoc or inline comments to each algorithm file explaining the strategy (some files are opaque without domain knowledge)
- [ ] Enable stricter TypeScript (tseslint `strictTypeChecked`) as recommended by the Vite template
