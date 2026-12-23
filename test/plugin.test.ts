import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "code-pulse-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const env = { ...process.env, HOME: dir, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null" };
const cli = (...args: string[]) => {
  const run = spawnSync(process.execPath, ["plugin/cli.mjs", ...args], { encoding: "utf8", env });
  return { code: run.status, out: run.stdout, err: run.stderr };
};

describe("command line", () => {
  it("blast lists the files that import a file, by distance", () => {
    const root = join(dir, "app");
    mkdirSync(join(root, "node_modules/x"), { recursive: true });
    writeFileSync(join(root, "a.ts"), "export const a = 1");
    writeFileSync(join(root, "b.ts"), 'import { a } from "./a.js"');
    writeFileSync(join(root, "c.tsx"), 'import "./b"');
    writeFileSync(join(root, "d.js"), 'require("./d2")');
    writeFileSync(join(root, "node_modules/x/e.js"), 'require("../../a")');
    const run = cli("blast", "a.ts", "--root", root, "--json");
    expect(run.code).toBe(0);
    expect(JSON.parse(run.out)).toMatchObject({ file: "a.ts", projectFiles: 4, affected: [{ file: "b.ts", hop: 1 }, { file: "c.tsx", hop: 2 }], unresolvedRelativeImports: 1 });
  });

  it("cadence reads the git log and never runs a program that the repository names", () => {
    const repo = join(dir, "repo");
    mkdirSync(repo);
    const git = (args: string[], at = "2026-12-24T22:00:00+09:00") =>
      expect(spawnSync("git", ["-C", repo, "-c", "user.name=Ada", "-c", "user.email=a@example.com", ...args], { env: { ...env, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } }).status).toBe(0);
    git(["init", "-q"]);
    expect(cli("cadence", repo).code).toBe(2);
    git(["commit", "-q", "--allow-empty", "-m", "one"]);
    git(["commit", "-q", "--allow-empty", "-m", "two"], "2026-12-26T10:00:00+09:00");
    git(["config", "log.showSignature", "true"]);
    const report = JSON.parse(cli("cadence", repo, "--json").out);
    expect(report).toMatchObject({ commits: 2, authors: 1, busFactor: 1, afterHoursPct: 50, weekendPct: 50 });
    expect(report.matrix[3][22]).toBe(1);
    expect(report.matrix[5][10]).toBe(1);
  });

  it("wrong usage exits with 2 and a short message", () => {
    for (const args of [["nope"], ["blast"], ["blast", "missing.ts"], ["blast", "README.md"], ["cadence", join(dir, "none")], ["--bogus"]]) {
      const run = cli(...args);
      expect(run.code, args.join(" ")).toBe(2);
      expect(run.err).toMatch(/^code-pulse-ext: [^\n]+\n$/);
    }
  });
});

it("the extension asks only for storage and says what it does", () => {
  const manifest = JSON.parse(readFileSync("plugin/manifest.json", "utf8"));
  expect(manifest.permissions).toEqual(["storage"]);
  expect(manifest.host_permissions).toBeUndefined();
});
