#!/usr/bin/env node
// Runs the workbench's own engine on a local project. Reads source files or the git log, writes nothing, uses no network.
import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { analyzeCommitCadence, computeBlastRadius, parseCommitLog } from "../src/core/codePulseEngine.ts";
import { SOURCE_FILE, buildImportGraph } from "../src/core/importGraph.ts";

const USAGE = `code-pulse-ext: what a change reaches, and when a team commits

  node plugin/cli.mjs blast FILE [--root FOLDER] [--json]
      Which files of a JavaScript or TypeScript project import FILE, directly or through others.
      Follows relative paths in import, export ... from, import() and require(); not aliases such as "@/x".
  node plugin/cli.mjs cadence [REPOSITORY] [--since DATE] [--json]
      Commit hours, bus factor and burnout score from the git log (merges left out, authors' local time).

--root defaults to the current folder. Folders named node_modules, dist, build, coverage and hidden ones are skipped.
Exit codes: 0 done, 2 wrong usage or unreadable input`;

class UsageError extends Error {}

/** File and author names must not be able to control the terminal. */
const plain = (text) => String(text).replace(/[\p{Cc}\p{Cf}]/gu, "?");
const SKIPPED = new Set(["node_modules", "dist", "build", "coverage"]);
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function readSources(root) {
  const sources = new Map();
  const folders = [root];
  while (folders.length > 0) {
    const folder = folders.pop();
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith(".") && !SKIPPED.has(entry.name)) folders.push(path);
      } else if (entry.isFile() && SOURCE_FILE.test(entry.name)) {
        sources.set(relative(root, path).split(sep).join("/"), readFileSync(path, "utf8"));
      }
    }
  }
  return new Map([...sources].sort(([a], [b]) => (a < b ? -1 : 1)));
}

function blast(file, values) {
  if (!file) throw new UsageError("blast needs a file");
  const root = resolve(values.root ?? ".");
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`not a folder: ${root}`);
  // Seen from the current folder first, then from --root.
  const path = [resolve(file), resolve(root, file)].find((p) => lstatSync(p, { throwIfNoEntry: false })?.isFile());
  if (!path) throw new UsageError(`no such file: ${file}`);
  const id = relative(root, path).split(sep).join("/");
  const sources = readSources(root);
  if (!sources.has(id)) throw new UsageError(`${file} is not a JavaScript or TypeScript source file under ${root}`);
  const graph = buildImportGraph(sources);
  const result = computeBlastRadius(graph, id);
  const affected = Object.entries(result.distances)
    .filter(([, hop]) => hop > 0)
    .map(([name, hop]) => ({ file: name, hop }));
  const others = sources.size - 1;
  if (values.json) {
    return JSON.stringify({ file: id, projectFiles: sources.size, affectedFiles: affected.length, affected, unresolvedRelativeImports: graph.unresolved, bareImports: graph.bare }, null, 2);
  }
  return [
    `${plain(id)}: a change can reach ${affected.length} of ${others} other files`,
    ...affected.map((a) => `  H${a.hop}  ${plain(a.file)}`),
    `Not followed: ${graph.bare} imports by package name or alias, ${graph.unresolved} relative imports without a source file`,
  ].join("\n");
}

function cadence(repository, values) {
  const folder = repository ?? ".";
  if (!statSync(folder, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`not a folder: ${folder}`);
  const args = ["-C", folder, "log", "--no-merges", "--no-show-signature", "--no-color", "--format=%aI%x09%aN"];
  if (values.since !== undefined) args.push(`--since=${values.since}`);
  const git = spawnSync("git", args, { encoding: "utf8", maxBuffer: 2 ** 30 });
  if (git.error) throw new UsageError(`git did not run: ${git.error.message}`);
  if (git.status !== 0) throw new UsageError(`git: ${git.stderr.trim()}`);
  const { profile, commits, authors } = parseCommitLog(git.stdout);
  const result = analyzeCommitCadence(profile);
  if (values.json) {
    return JSON.stringify({ commits, authors, busFactor: profile.busFactor, topAuthorSharePct: profile.topAuthorSharePct, ...result, matrix: profile.matrix }, null, 2);
  }
  if (commits === 0) return "No commits in this range";
  const most = profile.matrix.flat().reduce((a, b) => Math.max(a, b), 0);
  const cell = (n) => (n === 0 ? "." : String(Math.ceil((n / most) * 9)));
  return [
    `${commits} commits by ${authors} ${authors === 1 ? "author" : "authors"}`,
    `After hours ${result.afterHoursPct}%  weekend ${result.weekendPct}%  bus factor ${profile.busFactor}  top author ${profile.topAuthorSharePct}%`,
    `${result.verdict} (${result.burnoutRisk}/100, a rule of thumb: see the README)`,
    "     00    06    12    18",
    ...profile.matrix.map((row, day) => `${DAYS[day]}  ${row.map(cell).join("")}`),
  ].join("\n");
}

try {
  const text = { type: "string" };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { root: text, since: text, json: { type: "boolean" }, help: { type: "boolean", short: "h" } },
  });
  const [command, target, extra] = positionals;
  if (values.help || !command) {
    console.log(USAGE);
  } else {
    if (extra !== undefined) throw new UsageError(`unexpected argument "${extra}"`);
    if (command === "blast") console.log(blast(target, values));
    else if (command === "cadence") console.log(cadence(target, values));
    else throw new UsageError(`unknown command "${command}"; try --help`);
  }
} catch (err) {
  if (!(err instanceof UsageError) && !String(err.code).startsWith("ERR_PARSE_ARGS") && !err.syscall) throw err;
  console.error(`code-pulse-ext: ${plain(err.message)}`);
  process.exitCode = 2;
}
