import { describe, expect, it } from "vitest";
import { BLAST_PRESETS, computeBlastRadius, sanitizeShareState } from "../src/core/codePulseEngine";

describe("share links restore only state that exists", () => {
  it("a root node from another preset falls back to the preset's default root", () => {
    const s = sanitizeShareState({ presetId: "linux-kernel", rootId: "cart-store" });
    expect(s).toEqual({ presetId: "linux-kernel", rootId: "mm-page" });
  });

  it("batch size is an integer between 1 and 64, and unknown ids are dropped", () => {
    expect(sanitizeShareState({ batchSize: "1e9", mode: "x", profileId: "nope" })).toEqual({});
    expect(sanitizeShareState({ batchSize: 999 }).batchSize).toBe(64);
    expect(sanitizeShareState({ batchSize: 7.6, mode: "cadence" })).toEqual({ batchSize: 8, mode: "cadence" });
    expect(sanitizeShareState("junk")).toEqual({});
  });

  it("node ids that collide with Object.prototype keys are still traversed", () => {
    const preset = { ...BLAST_PRESETS[0], nodes: [{ ...BLAST_PRESETS[0].nodes[0], id: "a" }, { ...BLAST_PRESETS[0].nodes[0], id: "constructor" }], edges: [{ from: "a", to: "constructor" }] };
    const res = computeBlastRadius(preset as never, "a");
    expect(res.affectedCount).toBe(2);
    expect(res.distances.constructor).toBe(1);
  });
});
