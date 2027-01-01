# Changelog

## [1.2.1] - 2027-01-02

### Fixed
- `blast` missed every importer of a script with a hand-written declaration file beside it (`x.js` and `x.d.ts`): only the declaration file was linked. A change in either file now reaches the importers.
- `blast` did not resolve `./types.js` to `types.d.ts`, `./esm.mjs` to `esm.d.mts`, `./view.js` to `view.jsx` or `./old.jsx` to `old.ts`, and counted them as imports without a source file.
- Extension: uploads and GitHub's own pages in a README (`user-attachments`, `codespaces`, `advisories` and others) counted as repositories. The switch in the popup changed only the tab in front; it now works in every open GitHub tab.

## [1.2.0] - 2026-12-24

### Added
- The command line tool now does something: `blast FILE` lists the JavaScript or TypeScript files that import a file, directly or through others, and `cadence` computes the 7 x 24 commit hours, bus factor and burnout score of a repository. Before, it printed the branch name and a link. The import scanner agrees with the TypeScript parser on 4,900 files with 13,300 imports.
- Cadence view: paste a git log to see your own repository. Share links carry the hourly counts, never names.

### Fixed
- SVG export of the React and Vue graph was not valid XML (`<NavHeader />` in a label), so the file did not open and the PNG export produced nothing.
- Tensor view: the memory and several weight counts were made up (12 MB for a 1 MiB embedding output, 12.6M weights for a 4.2M attention layer). They are now computed from the shapes.
- The CODEOWNERS export wrote `* owner` for each owner, of which only the last one counts, and used file names and cut-off addresses as owners. It now has one line per file with the full list address, and is offered only for the Linux graph. Two kernel paths were wrong.
- Burnout score: computed from rounded shares, which could move it across a limit. A repository without commits was called healthy; below 30 commits there is no verdict now.
- Scope lesson: `this` at the top level of a module is `undefined`, not `globalThis`. Play at the last step starts again.
- Example graphs and profiles are marked as examples.
- Extension: asks only for `storage` (was also `activeTab` and access to github.com), counts repositories instead of links, stays away when there are none, and follows GitHub's in-page navigation. Its description says what it does.
- Ctrl+R and Cmd+1 triggered the app's own shortcuts; Share and PNG export reported success even when they failed.
- Graph nodes can be reached with the keyboard, and the page is usable on a phone.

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
