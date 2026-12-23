# code-pulse-ext

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-F43F5E?style=for-the-badge)](https://omakasekim.github.io/code-pulse-ext/)
[![Chrome MV3](https://img.shields.io/badge/Plugin-Chrome%20MV3%20%2B%20CLI-0EA5E9?style=for-the-badge)](#command-line)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)

> **What a change reaches, how JavaScript scopes work, and when a team commits.** A command line tool that analyses your own project, and a browser workbench with example graphs, a scope stepper and a commit heatmap.

## What it does

| Part | On your own code | In the workbench |
| --- | --- | --- |
| Blast radius | `blast FILE`: every JavaScript or TypeScript file that imports it, directly or through others | Four hand-drawn example graphs: React/Vue store, Linux subsystems with their review lists, Flutter widgets, a transformer block |
| Tensor sizes | | Output shape, weights and output memory per layer for batch sizes 1 to 64 |
| JS scope X-Ray | | Two stepped lessons: closures, and prototypes with `this` |
| Commit cadence | `cadence`: 7 x 24 commit hours, bus factor and score from the git log | The same for a pasted git log, next to three example profiles; SVG badge |

## Architecture

```mermaid
flowchart LR
  A[git log] --> B[codePulseEngine.ts]
  G[Source files] --> H[importGraph.ts] --> B
  B --> C[Blast-Radius & Tensor Graph]
  B --> D[JS Scope & Prototype Stepper]
  B --> E[7x24 Cadence & Burnout Heatmap]
  C & D & E --> F[WorkbenchShell: ⌘K · #state= · SVG/PNG/MD/JSON]
```

## Command line

Needs Node 22.18 or newer, and no `npm install`.

```bash
node plugin/cli.mjs blast src/core/codePulseEngine.ts --root .
node plugin/cli.mjs cadence path/to/repository --since "6 months ago"
```

Both take `--json`. The tool writes no files and uses no network. `blast` follows relative paths in `import`, `export ... from`, `import()` and `require()`. It does not follow package names or path aliases such as `@/x`, and says how many it left out.

## How the numbers are made

- **Burnout score**: 1.15 x the share of commits before 08:00 or from 20:00, plus 1.1 x the weekend share, plus 22 if the bus factor is 1, at most 100. From 35 it is called elevated, from 65 high. Below 30 commits there is no verdict. This is a rule of thumb, not a medical or statistical measure.
- **Hours** are the author's local time as git recorded it. Merges are left out.
- **Bus factor**: the fewest authors who made at least half of the commits.
- **Tensor memory** is the layer's output tensor alone (FP16, logits FP32). Weights, gradients, attention scores and optimiser state come on top.
- The example graphs and example profiles are illustrations, not measurements of the named projects.

## Quickstart

```bash
npm install   # Node 22.12 or newer
npm run dev
```

Run tests and production build:

```bash
npm test && npm run build
```

Share links (`#state=`) restore only known presets, nodes, lessons and profiles, a batch size between 1 and 64, and the hourly counts of an imported log. Author names are never part of a link. See [CHANGELOG.md](CHANGELOG.md).

## Plugin Installation

Open `chrome://extensions`, turn on Developer Mode, choose **Load unpacked** and select `./plugin`. The extension shows how many distinct GitHub repositories a README links to, and links to the workbench. Its only permission is `storage`, for the on/off switch.

## License

[MIT](LICENSE)
