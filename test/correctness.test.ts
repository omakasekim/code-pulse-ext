import { describe, expect, it } from "vitest";
import {
  BLAST_PRESETS,
  CADENCE_PROFILES,
  JS_SCOPE_SCENARIOS,
  activationMiB,
  analyzeCommitCadence,
  blastSvg,
  cadenceSvg,
  codeowners,
  computeBlastRadius,
  escapeXml,
  parseCommitLog,
  sanitizeShareState,
} from "../src/core/codePulseEngine";

/** Enough of an XML check for these pictures: every tag closes, and no bare & or < is left in text. */
function assertWellFormed(svg: string) {
  const open: string[] = [];
  const rest = svg.replace(/<(\/?)([a-zA-Z]+)((?: [\w:-]+="[^"<&]*")*)(\/?)>/g, (_, close, name, __, self) => {
    if (close) expect(open.pop()).toBe(name);
    else if (!self) open.push(name);
    return "";
  });
  expect(open).toEqual([]);
  expect(rest.replace(/&(?:amp|lt|gt|quot);/g, "")).not.toMatch(/[<>&]/);
}

describe("exports", () => {
  it("are well-formed SVG for every graph, although labels are JSX tags", () => {
    for (const preset of BLAST_PRESETS) assertWellFormed(blastSvg(preset, computeBlastRadius(preset, preset.defaultRoot)));
    for (const profile of CADENCE_PROFILES) assertWellFormed(cadenceSvg(profile));
    expect(escapeXml('<A & "B">\u0000')).toBe("&lt;A &amp; &quot;B&quot;&gt;");
  });

  it("CODEOWNERS names each affected file once, with a full address", () => {
    const linux = BLAST_PRESETS.find((p) => p.id === "linux-kernel")!;
    const text = codeowners(linux, computeBlastRadius(linux, "skbuff"));
    expect(text).toBe("/net/core/skbuff.c netdev@vger.kernel.org\n/net/ipv4/tcp_output.c netdev@vger.kernel.org\n/io_uring/rw.c io-uring@vger.kernel.org\n");
  });
});

describe("tensor sizes follow from the shapes", () => {
  it("weights and activations of one block", () => {
    const [embed, attn, norm, ffn, logits] = BLAST_PRESETS.find((p) => p.isTensor)!.nodes;
    expect([embed, attn, norm, ffn, logits].map((n) => activationMiB(n, 1))).toEqual([1, 1, 1, 4, 62.5]);
    expect([embed, attn, norm, ffn, logits].map((n) => n.params)).toEqual([32_768_000, 4_194_304, 1024, 12_582_912, 32_768_000]);
    expect(activationMiB(logits, 16)).toBe(1000);
  });
});

describe("commit log", () => {
  const line = (at: string, who: string) => `${at}\t${who}`;

  it("uses the author's own weekday and hour, and the smallest half for the bus factor", () => {
    const { profile, commits, authors, skippedLines } = parseCommitLog(
      [line("2026-12-24T23:30:00+09:00", "Ada"), line("2026-12-27T00:05:00-08:00", "Ada"), line("2026-12-21T09:00:00Z", "Bo"), line("2026-12-21T09:59:59Z", "Cy"), "junk", ""].join("\r\n")
    );
    expect({ commits, authors, skippedLines }).toEqual({ commits: 4, authors: 3, skippedLines: 1 });
    expect(profile.matrix[3][23]).toBe(1);
    expect(profile.matrix[6][0]).toBe(1);
    expect(profile.matrix[0][9]).toBe(2);
    expect(profile).toMatchObject({ busFactor: 1, topAuthorSharePct: 50 });
  });

  it("does not call an empty or tiny history healthy or burnt out", () => {
    expect(analyzeCommitCadence(parseCommitLog("").profile)).toMatchObject({ total: 0, burnoutRisk: 0, verdict: "NO COMMITS" });
    expect(analyzeCommitCadence(parseCommitLog(line("2026-12-24T23:30:00Z", "Ada")).profile).verdict).toContain("TOO FEW");
  });

  it("scores the exact shares, not the rounded ones", () => {
    // 109 of 311 after hours: 35.048% x 1.15 = 40.3. Rounded first it would be the same; 87 of 286 is 34.98 against 35.
    const matrix = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
    matrix[0][23] = 87;
    matrix[0][12] = 199;
    expect(analyzeCommitCadence({ ...CADENCE_PROFILES[0], matrix, busFactor: 2 })).toMatchObject({ burnoutRisk: 34, verdict: "HEALTHY CADENCE" });
  });

  it("an imported profile survives a share link, damaged ones do not", () => {
    const { matrix } = CADENCE_PROFILES[0];
    const custom = { matrix, busFactor: 2, topAuthorSharePct: 40 };
    expect(sanitizeShareState({ profileId: "custom", custom }).custom?.matrix).toEqual(matrix);
    for (const bad of [null, {}, { ...custom, matrix: [[1]] }, { ...custom, matrix: matrix.map((r) => r.map(() => "9")) }, { ...custom, busFactor: -1 }, { ...custom, topAuthorSharePct: 101 }]) {
      expect(sanitizeShareState({ profileId: "custom", custom: bad })).toEqual({});
    }
  });
});

it("the scope lesson agrees with a real module", () => {
  const next = ((start = 0) => { let count = start; return () => (count += 1); })(10);
  expect(next()).toBe(11);
  const detached = { greet(this: { name: string } | undefined) { return this!.name; } }.greet;
  expect(() => detached.call(undefined)).toThrow(TypeError);
  const frames = JS_SCOPE_SCENARIOS.find((s) => s.id === "prototype-this")!.frames;
  expect(frames[0].thisBinding).toContain("undefined");
});
