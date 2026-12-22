# Changelog

## [1.1.0] - 2026-12-22

### Fixed
- Share links (`#state=`) were restored unchecked: a root node from another preset showed a 0% blast radius, and any batch size (including strings such as `"1e9"`) reached the tensor VRAM maths. `sanitizeShareState` now keeps only known modes, presets and cadence profiles, falls back to the preset's default root, and clamps the batch size to the slider's 1 to 64.
- `computeBlastRadius` tracked visited nodes in a plain object, so a node id such as `constructor` counted as already visited and was never reached. It now uses a `Map`, an adjacency list built once (O(V + E) instead of O(V x E)) and a null-prototype `distances` record.
- `npm audit`: 6 advisories (3 critical, 3 moderate, all in the Vite/Vitest dev toolchain) down to 0.

### Changed
- Vite 5 to 8, `@vitejs/plugin-react` 4 to 6, Vitest 2 to 5. Production JS 189.76 kB to 183.63 kB (gzip 59.03 to 58.50 kB), CSS 16.67 kB to 15.20 kB, build 671 ms to 275 ms on the same machine.
- Pages workflow builds on Node 24. Extension manifest version 1.1.0 (content script unchanged).
- 3 new regression tests (6 in total).

## [1.0.0]

- Initial release.
