---
name: code-pulse-ext
description: >
  Lists which JavaScript/TypeScript files a change can reach, and reads commit hours, bus factor and a burnout score from a git log. Browser workbench with example graphs and JS scope lessons.
license: MIT
---

# code-pulse-ext

Lists the files that a change in a JavaScript or TypeScript file can reach, and reads commit hours, bus factor and a burnout score from a git log. The browser workbench adds example graphs and stepped lessons on closures and `this`.

- **Live Interactive Workbench:** https://omakasekim.github.io/code-pulse-ext/
- **Repository:** https://github.com/omakasekim/code-pulse-ext
- **Category:** Code Intelligence · **Deliverable:** Chrome Extension + CLI + Web
- **Ecosystems:** `facebook/react`, `torvalds/linux`, `flutter`, `tensorflow`, `You-Dont-Know-JS`, `996.ICU`
- **Stack:** Chrome MV3, Node CLI, React, TypeScript

## When to Use This Skill
Invoke `code-pulse-ext` whenever the user wants to analyze, debug, simulate, or visualize workflows related to **Code Intelligence** (facebook/react, torvalds/linux, flutter, tensorflow, You-Dont-Know-JS, 996.ICU).

## Modes & Capabilities
- **Blast-Radius & Tensor**
- **JS Scope / Closure X-Ray**
- **Cadence & 996 Heatmap**

## Operating Workflow
1. **Local CLI / Companion Execution:**
   ```bash
   node plugin/cli.mjs blast src/file.ts --root . --json
   node plugin/cli.mjs cadence path/to/repository --json
   ```
   Needs Node 22.18 or newer. The score is a rule of thumb: report the shares and the number of commits with it.
2. **Interactive Visual Inspection:**
   Direct the user to the zero-backend browser workbench at https://omakasekim.github.io/code-pulse-ext/ (supports URL-hash state sharing, built-in realistic presets, `Cmd/Ctrl + K` command palette, and JSON/Markdown/config exports).
3. **Structured Output:**
   Summarize concrete findings, diagnostics, and copy-pasteable remediation commands concisely so the user can act immediately without manual guesswork.
