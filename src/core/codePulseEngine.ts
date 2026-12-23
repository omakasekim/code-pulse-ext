export interface PulseNode {
  id: string;
  label: string;
  meta: string;
  owner: string;
  x: number;
  y: number;
  /** Trainable weights of the layer, counted without biases. */
  params?: number;
  /** Dimensions of the layer's output for a batch size. */
  dims?: (batch: number) => number[];
  bytesPerValue?: number;
}

export const tensorShape = (node: PulseNode, batch: number) => `[${node.dims?.(batch).join(", ") ?? ""}]`;

/** Memory of the layer's output tensor alone, in MiB. */
export function activationMiB(node: PulseNode, batch: number): number {
  if (!node.dims) return 0;
  return (node.dims(batch).reduce((a, b) => a * b, 1) * (node.bytesPerValue ?? 2)) / 2 ** 20;
}

const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, notation: "compact" });
export const formatParams = (params: number) => count.format(params);

export interface BlastPreset {
  id: string;
  name: string;
  ecosystem: string;
  description: string;
  isTensor?: boolean;
  /** The owners are review contacts for the file named in the label, so a CODEOWNERS file can be made. */
  hasReviewers?: boolean;
  defaultRoot: string;
  nodes: PulseNode[];
  edges: Array<{ from: string; to: string; label: string }>;
}

export const BLAST_PRESETS: BlastPreset[] = [
  {
    id: "react-vue",
    name: "React / Vue Reactivity Tree",
    ecosystem: "facebook/react · vuejs/core",
    description: "Click any state store or context provider to trace downstream component re-render waves and memoization boundaries.",
    defaultRoot: "cart-store",
    nodes: [
      { id: "cart-store", label: "useCartStore()", meta: "Zustand / Pinia", owner: "store/cart.ts", x: 60, y: 185 },
      { id: "header", label: "<NavHeader />", meta: "Subscribes: count", owner: "ui/Header.tsx", x: 290, y: 70 },
      { id: "drawer", label: "<CartDrawer />", meta: "Subscribes: items[]", owner: "ui/CartDrawer.tsx", x: 290, y: 205 },
      { id: "checkout", label: "<CheckoutBar />", meta: "Subscribes: total", owner: "ui/Checkout.tsx", x: 290, y: 340 },
      { id: "badge", label: "<CartBadge />", meta: "React.memo ✓", owner: "ui/Badge.tsx", x: 540, y: 70 },
      { id: "line-item", label: "<LineItemRow />", meta: "Unmemoized ⚠", owner: "ui/LineItem.tsx", x: 540, y: 205 },
      { id: "promo", label: "<PromoEngine />", meta: "Heavy Calc ⚠", owner: "ui/Promo.tsx", x: 540, y: 340 },
      { id: "stripe", label: "<StripeButton />", meta: "External Iframe", owner: "ui/Stripe.tsx", x: 770, y: 270 },
    ],
    edges: [
      { from: "cart-store", to: "header", label: "selector" },
      { from: "cart-store", to: "drawer", label: "items" },
      { from: "cart-store", to: "checkout", label: "subtotal" },
      { from: "header", to: "badge", label: "props.n" },
      { from: "drawer", to: "line-item", label: "map()" },
      { from: "checkout", to: "promo", label: "coupon" },
      { from: "checkout", to: "stripe", label: "amount" },
      { from: "promo", to: "stripe", label: "discount" },
    ],
  },
  {
    id: "linux-kernel",
    name: "Linux Kernel MAINTAINERS",
    ecosystem: "torvalds/linux",
    description: "Inspect subsystem blast radius and required MAINTAINERS sign-offs when modifying core kernel headers or allocators.",
    hasReviewers: true,
    defaultRoot: "mm-page",
    nodes: [
      { id: "mm-page", label: "mm/page_alloc.c", meta: "Buddy Allocator", owner: "linux-mm@kvack.org", x: 60, y: 195 },
      { id: "skbuff", label: "net/core/skbuff.c", meta: "Packet Buffers", owner: "netdev@vger.kernel.org", x: 300, y: 80 },
      { id: "ext4", label: "fs/ext4/inode.c", meta: "Page Cache I/O", owner: "linux-ext4@vger.kernel.org", x: 300, y: 205 },
      { id: "sched", label: "kernel/sched/fair.c", meta: "EEVDF Scheduler", owner: "linux-kernel@vger.kernel.org", x: 300, y: 335 },
      { id: "tcp", label: "net/ipv4/tcp_output.c", meta: "Zero-Copy TX", owner: "netdev@vger.kernel.org", x: 560, y: 80 },
      { id: "nvme", label: "drivers/nvme/host/core.c", meta: "DMA Scatter-Gather", owner: "linux-nvme@lists.infradead.org", x: 560, y: 205 },
      { id: "io-uring", label: "io_uring/rw.c", meta: "Async Ring SQE", owner: "io-uring@vger.kernel.org", x: 785, y: 150 },
    ],
    edges: [
      { from: "mm-page", to: "skbuff", label: "alloc_pages" },
      { from: "mm-page", to: "ext4", label: "folio_alloc" },
      { from: "mm-page", to: "sched", label: "numa_hint" },
      { from: "skbuff", to: "tcp", label: "skb_clone" },
      { from: "ext4", to: "nvme", label: "submit_bio" },
      { from: "nvme", to: "io-uring", label: "cqe_post" },
      { from: "tcp", to: "io-uring", label: "send_zc" },
    ],
  },
  {
    id: "flutter-tree",
    name: "Flutter Widget & Repaint Tree",
    ecosystem: "flutter/flutter",
    description: "Visualize BoxConstraints propagation and how RepaintBoundary isolates high-FPS canvas animations from ancestor rebuilds.",
    defaultRoot: "scaffold",
    nodes: [
      { id: "scaffold", label: "Scaffold", meta: "Tight Constraints", owner: "material/scaffold.dart", x: 60, y: 195 },
      { id: "layout", label: "LayoutBuilder", meta: "Responsive Break", owner: "widgets/layout.dart", x: 295, y: 195 },
      { id: "sliver", label: "CustomScrollView", meta: "SliverConstraints", owner: "widgets/scroll.dart", x: 530, y: 105 },
      { id: "repaint", label: "RepaintBoundary", meta: "Isolated Layer ✓", owner: "rendering/proxy.dart", x: 530, y: 295 },
      { id: "list-tile", label: "SliverList Tiles", meta: "Viewport Culled", owner: "widgets/sliver.dart", x: 765, y: 105 },
      { id: "custom-paint", label: "CustomPaint 120Hz", meta: "Impeller Metal", owner: "rendering/paint.dart", x: 765, y: 295 },
    ],
    edges: [
      { from: "scaffold", to: "layout", label: "constraints" },
      { from: "layout", to: "sliver", label: "maxWidth" },
      { from: "layout", to: "repaint", label: "layer" },
      { from: "sliver", to: "list-tile", label: "buildChild" },
      { from: "repaint", to: "custom-paint", label: "rasterCache" },
    ],
  },
  {
    id: "tensorflow-graph",
    name: "TensorFlow / Transformer Shapes",
    ecosystem: "tensorflow/tensorflow · pytorch",
    description: "One transformer block, 512 tokens, width 1024. Adjust the batch size to see output shapes, weights and the memory of each output tensor (FP16, logits FP32).",
    isTensor: true,
    defaultRoot: "embed",
    nodes: [
      { id: "embed", label: "TokenEmbedding", meta: "Vocab 32,000 → 1024", owner: "tf.keras.layers.Embedding", x: 55, y: 195, params: 32_000 * 1024, dims: (b) => [b, 512, 1024] },
      { id: "attn", label: "MultiHeadAttention", meta: "16 heads · Q K V O", owner: "tf.keras.layers.MultiHeadAttention", x: 295, y: 110, params: 4 * 1024 * 1024, dims: (b) => [b, 16, 512, 64] },
      { id: "norm", label: "RMSNorm + Residual", meta: "One scale per channel", owner: "tf.keras.layers.RMSNormalization", x: 295, y: 290, params: 1024, dims: (b) => [b, 512, 1024] },
      { id: "ffn", label: "SwiGLU FFN", meta: "1024 → 4096 → 1024", owner: "tf.keras.layers.Dense (3 kernels)", x: 550, y: 195, params: 3 * 1024 * 4096, dims: (b) => [b, 512, 4096] },
      { id: "logits", label: "LM Head Softmax", meta: "FP32 logits", owner: "tf.nn.softmax", x: 785, y: 195, params: 1024 * 32_000, dims: (b) => [b, 512, 32_000], bytesPerValue: 4 },
    ],
    edges: [
      { from: "embed", to: "attn", label: "FP16" },
      { from: "embed", to: "norm", label: "residual" },
      { from: "attn", to: "ffn", label: "proj" },
      { from: "norm", to: "ffn", label: "skip" },
      { from: "ffn", to: "logits", label: "hidden" },
    ],
  },
];

export interface BlastResult {
  distances: Record<string, number>;
  affectedCount: number;
  blastPct: number;
  owners: string[];
}

export interface BlastGraph {
  nodes: Array<{ id: string; owner: string }>;
  edges: Array<{ from: string; to: string }>;
}

export function computeBlastRadius(preset: BlastGraph, rootId: string): BlastResult {
  // A Map, not an object literal: ids such as "constructor" would otherwise count as already visited.
  const dist = new Map<string, number>([[rootId, 0]]);
  const out = new Map<string, string[]>();
  for (const edge of preset.edges) {
    const list = out.get(edge.from);
    if (list) list.push(edge.to);
    else out.set(edge.from, [edge.to]);
  }
  const queue: string[] = [rootId];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist.get(cur)!;
    for (const to of out.get(cur) ?? []) {
      if (!dist.has(to)) {
        dist.set(to, d + 1);
        queue.push(to);
      }
    }
  }
  const distances: Record<string, number> = Object.assign(Object.create(null), Object.fromEntries(dist));
  const affectedNodes = preset.nodes.filter((n) => dist.has(n.id));
  const owners = Array.from(new Set(affectedNodes.map((n) => n.owner)));
  return {
    distances,
    affectedCount: affectedNodes.length,
    blastPct: Math.round((affectedNodes.length / Math.max(1, preset.nodes.length)) * 100),
    owners,
  };
}

export interface JsScopeFrame {
  line: number;
  title: string;
  explanation: string;
  thisBinding: string;
  scopes: Array<{ name: string; bindings: string[] }>;
  heap: string[];
}

export interface JsScopeScenario {
  id: string;
  name: string;
  code: string[];
  frames: JsScopeFrame[];
}

export const JS_SCOPE_SCENARIOS: JsScopeScenario[] = [
  {
    id: "closure-counter",
    name: "Closure & Lexical Environment",
    code: [
      "function makeCounter(start = 0) {",
      "  let count = start;",
      "  return function inc() {",
      "    count += 1;",
      "    return count;",
      "  };",
      "}",
      "const next = makeCounter(10);",
      "next(); // -> 11",
    ],
    frames: [
      {
        line: 8,
        title: "Invoke makeCounter(10)",
        explanation: "A new LexicalEnvironment is created for makeCounter with start=10 and count=10.",
        thisBinding: "undefined (strict mode)",
        scopes: [
          { name: "Global Scope", bindings: ["makeCounter: fn", "next: <uninitialized>"] },
          { name: "makeCounter() Env", bindings: ["start: 10", "count: 10"] },
        ],
        heap: ["0xA1: Closure(inc) [[Environment]] -> makeCounter Env"],
      },
      {
        line: 3,
        title: "Return Inner Function inc()",
        explanation: "makeCounter pops off the call stack, but count survives on the heap because inc.[[Environment]] retains it.",
        thisBinding: "undefined",
        scopes: [
          { name: "Global Scope", bindings: ["makeCounter: fn", "next: 0xA1 (inc)"] },
          { name: "Retained Closure Env", bindings: ["count: 10 (heap-allocated)"] },
        ],
        heap: ["0xA1: inc() -> holds live reference to count@0xB4"],
      },
      {
        line: 4,
        title: "Execute next() → Mutate Captured count",
        explanation: "Identifier lookup misses inc's local scope and resolves count in its lexical parent environment (10 → 11).",
        thisBinding: "undefined",
        scopes: [
          { name: "Global Scope", bindings: ["next: 0xA1"] },
          { name: "Retained Closure Env", bindings: ["count: 11 (mutated)"] },
          { name: "inc() Call Frame", bindings: ["<no local vars>"] },
        ],
        heap: ["0xB4: count = 11", "Return value: 11"],
      },
    ],
  },
  {
    id: "prototype-this",
    name: "Prototype Chain & `this` Binding",
    code: [
      "const proto = { greet() { return `Hi ${this.name}`; } };",
      "const dev = Object.create(proto);",
      "dev.name = 'Ada';",
      "dev.greet(); // Implicit binding: this === dev",
      "const detached = dev.greet;",
      "detached(); // Lost binding: this === undefined",
    ],
    frames: [
      {
        line: 2,
        title: "Object.create(proto) Link",
        explanation: "Creates empty object dev whose internal [[Prototype]] slot points directly to proto.",
        thisBinding: "undefined (module top level)",
        scopes: [{ name: "Module Scope", bindings: ["proto: 0x10", "dev: 0x20"] }],
        heap: ["0x10 proto: { greet: fn }", "0x20 dev: { [[Prototype]]: 0x10 }"],
      },
      {
        line: 4,
        title: "Property Delegation + Implicit `this`",
        explanation: "Engine checks dev.greet (miss) → follows [[Prototype]] to proto.greet (hit), binding `this` to call-site receiver `dev`.",
        thisBinding: "dev (0x20 { name: 'Ada' })",
        scopes: [
          { name: "Module Scope", bindings: ["proto: 0x10", "dev: 0x20"] },
          { name: "greet() Frame", bindings: ["this: dev", "return: 'Hi Ada'"] },
        ],
        heap: ["0x20 dev: { name: 'Ada', [[Prototype]]: 0x10 }"],
      },
      {
        line: 6,
        title: "Detached Reference Loses `this`",
        explanation: "Calling detached() without an object prefix drops implicit receiver binding; in strict mode `this` becomes undefined.",
        thisBinding: "undefined (TypeError on this.name)",
        scopes: [
          { name: "Module Scope", bindings: ["detached: proto.greet"] },
          { name: "detached() Frame", bindings: ["this: undefined ⚠"] },
        ],
        heap: ["Fix: dev.greet.bind(dev) or arrow wrapper () => dev.greet()"],
      },
    ],
  },
];

export interface CadenceProfile {
  id: string;
  name: string;
  ecosystem: string;
  busFactor: number;
  topAuthorSharePct: number;
  matrix: number[][]; // 7 days (Mon..Sun) x 24 hours
}

function makeMatrix(seed: "healthy" | "crunch" | "solo"): number[][] {
  return Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: 24 }, (_, hr) => {
      const isWeekend = day >= 5;
      const isWorkHr = hr >= 9 && hr <= 18;
      if (seed === "healthy") {
        if (isWeekend) return hr === 11 ? 1 : 0;
        return isWorkHr ? ((day * 3 + hr * 5) % 6) + 2 : hr === 19 ? 1 : 0;
      }
      if (seed === "crunch") {
        // 996.ICU signature: heavy 9am-10pm Mon-Sat + late night & weekend spikes
        if (day === 6) return hr >= 10 && hr <= 22 ? 6 : 1;
        if (day === 5) return hr >= 9 && hr <= 23 ? 7 : 1;
        return hr >= 20 || hr <= 1 ? 8 : hr >= 9 && hr <= 19 ? ((day * 5 + hr * 3) % 4) + 3 : 0;
      }
      // solo maintainer: late evenings + weekends
      return isWeekend && hr >= 10 && hr <= 22 ? 6 : hr >= 20 || hr <= 1 ? 5 : 1;
    })
  );
}

export const CADENCE_PROFILES: CadenceProfile[] = [
  { id: "healthy-oss", name: "Healthy Async Team", ecosystem: "Sustainable OSS", busFactor: 5, topAuthorSharePct: 26, matrix: makeMatrix("healthy") },
  { id: "crunch-996", name: "Pre-Launch Crunch (996 Alert)", ecosystem: "996.ICU Detector", busFactor: 3, topAuthorSharePct: 48, matrix: makeMatrix("crunch") },
  { id: "solo-hero", name: "Bus-Factor-1 Maintainer", ecosystem: "Maintainer Risk", busFactor: 1, topAuthorSharePct: 87, matrix: makeMatrix("solo") },
];

/** The weekday and hour are the author's own local time, which is what git records. */
export function parseCommitLog(text: string): { profile: CadenceProfile; commits: number; authors: number; skippedLines: number } {
  const matrix = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const byAuthor = new Map<string, number>();
  let commits = 0;
  let skippedLines = 0;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "") continue;
    const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):\d\d:\d\d(?:Z|[+-]\d\d:\d\d)\t(.*)$/.exec(line);
    const date = m && new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    if (!m || !date || date.getUTCDate() !== Number(m[3]) || Number(m[4]) > 23) {
      skippedLines++;
      continue;
    }
    matrix[(date.getUTCDay() + 6) % 7][Number(m[4])]++;
    const author = m[5].trim() || "(no name)";
    byAuthor.set(author, (byAuthor.get(author) ?? 0) + 1);
    commits++;
  }
  const counts = [...byAuthor.values()].sort((a, b) => b - a);
  let busFactor = 0;
  for (let covered = 0; covered * 2 < commits; busFactor++) covered += counts[busFactor];
  return {
    profile: {
      id: CUSTOM_PROFILE_ID,
      name: "Your git log",
      ecosystem: "Imported",
      busFactor,
      topAuthorSharePct: commits ? Math.round((counts[0] / commits) * 100) : 0,
      matrix,
    },
    commits,
    authors: byAuthor.size,
    skippedLines,
  };
}

export const CUSTOM_PROFILE_ID = "custom";
export const GIT_LOG_COMMAND = "git log --no-merges --format='%aI%x09%aN'";

/** Below this a single evening decides the score. */
export const MIN_COMMITS = 30;

export function analyzeCommitCadence(profile: CadenceProfile) {
  let total = 0;
  let afterHours = 0;
  let weekend = 0;
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const v = profile.matrix[d][h];
      total += v;
      if (d >= 5) weekend += v;
      if (h < 8 || h >= 20) afterHours += v;
    }
  }
  if (total === 0) return { total, afterHoursPct: 0, weekendPct: 0, burnoutRisk: 0, verdict: "NO COMMITS" };
  // Shares are rounded for display only, so rounding cannot move the score across a limit.
  const afterHoursShare = (afterHours / total) * 100;
  const weekendShare = (weekend / total) * 100;
  const score = Math.min(100, afterHoursShare * 1.15 + weekendShare * 1.1 + (profile.busFactor <= 1 ? 22 : 0));
  const burnoutRisk = Math.floor(score + 1e-9);
  const verdict = total < MIN_COMMITS ? "TOO FEW COMMITS TO JUDGE" : burnoutRisk >= 65 ? "HIGH BURNOUT / 996 RISK" : burnoutRisk >= 35 ? "ELEVATED CRUNCH" : "HEALTHY CADENCE";
  return { total, afterHoursPct: Math.round(afterHoursShare), weekendPct: Math.round(weekendShare), burnoutRisk, verdict };
}

export const escapeXml = (text: string) =>
  text
    // Characters that XML 1.0 does not allow at all, even escaped.
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function blastSvg(preset: BlastPreset, blast: BlastResult): string {
  const at = new Map(preset.nodes.map((n) => [n.id, n]));
  const edges = preset.edges
    .map((e) => {
      const a = at.get(e.from);
      const b = at.get(e.to);
      if (!a || !b) return "";
      const hot = e.from in blast.distances && e.to in blast.distances;
      return `<line x1="${a.x + 174}" y1="${a.y + 38}" x2="${b.x}" y2="${b.y + 38}" stroke="${hot ? "#F43F5E" : "#334155"}" stroke-width="${hot ? 2.4 : 1.5}"/>`;
    })
    .join("");
  const nodes = preset.nodes
    .map((n) => {
      const hop = blast.distances[n.id];
      const color = hop === 0 ? "#F43F5E" : hop === 1 ? "#F59E0B" : hop !== undefined ? "#38BDF8" : "#334155";
      return `<g transform="translate(${n.x},${n.y})"><rect width="174" height="76" rx="10" fill="#0F172A" stroke="${color}" stroke-width="2"/><text x="12" y="26" fill="#F8FAFC" font-family="Inter,sans-serif" font-size="11.5" font-weight="700">${escapeXml(n.label)}</text><text x="12" y="45" fill="#94A3B8" font-family="JetBrains Mono,monospace" font-size="9.5">${escapeXml(n.meta)}</text><text x="12" y="63" fill="${hop === undefined ? "#94A3B8" : color}" font-family="JetBrains Mono,monospace" font-size="9.5">${hop !== undefined ? `HOP H${hop}` : "NOT AFFECTED"}</text></g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="980" height="450" viewBox="0 0 980 450"><rect width="980" height="450" fill="#070B14"/>${edges}${nodes}</svg>`;
}

export function cadenceSvg(profile: CadenceProfile): string {
  const c = analyzeCommitCadence(profile);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="90" viewBox="0 0 560 90"><rect width="560" height="90" rx="12" fill="#0F172A" stroke="#1E293B"/><text x="20" y="34" fill="#F8FAFC" font-family="Inter,sans-serif" font-size="14" font-weight="700">code-pulse-ext · ${escapeXml(profile.name)}</text><text x="20" y="58" fill="#FB7185" font-family="JetBrains Mono,monospace" font-size="12">${c.verdict} · Risk ${c.burnoutRisk}/100 · Bus Factor ${profile.busFactor}</text></svg>`;
}

/** One line per affected file. A list of "* owner" lines would not work: in CODEOWNERS only the last match counts. */
export function codeowners(preset: BlastPreset, blast: BlastResult): string {
  return preset.nodes.filter((n) => n.id in blast.distances).map((n) => `/${n.label} ${n.owner}`).join("\n") + "\n";
}

export const MODES = ["blast", "scope", "cadence"] as const;
export type ModeId = (typeof MODES)[number];
export const BATCH_MIN = 1;
export const BATCH_MAX = 64;

export interface ShareState {
  mode?: ModeId;
  presetId?: string;
  rootId?: string;
  batchSize?: number;
  profileId?: string;
  scenarioId?: string;
  custom?: CadenceProfile;
}

/** Imported counts travel in the link without author names. */
function sanitizeCustomProfile(raw: unknown): CadenceProfile | undefined {
  const r = raw as { matrix?: unknown; busFactor?: unknown; topAuthorSharePct?: unknown } | null | undefined;
  const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 1e9;
  if (!r || !isCount(r.busFactor) || !isCount(r.topAuthorSharePct) || r.topAuthorSharePct > 100) return undefined;
  if (!Array.isArray(r.matrix) || r.matrix.length !== 7) return undefined;
  if (!r.matrix.every((row) => Array.isArray(row) && row.length === 24 && row.every(isCount))) return undefined;
  return { id: CUSTOM_PROFILE_ID, name: "Imported git log", ecosystem: "Imported", busFactor: r.busFactor, topAuthorSharePct: r.topAuthorSharePct, matrix: r.matrix as number[][] };
}

/**
 * Share links carry state in the URL hash, so anyone can craft one. Only ids that exist are kept, a
 * root node must belong to the shared preset, and the batch size is clamped to the slider's range.
 */
export function sanitizeShareState(raw: unknown): ShareState {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out: ShareState = {};
  if (MODES.includes(r.mode as ModeId)) out.mode = r.mode as ModeId;
  const preset = BLAST_PRESETS.find((p) => p.id === r.presetId);
  if (preset) {
    out.presetId = preset.id;
    out.rootId = preset.nodes.some((n) => n.id === r.rootId) ? (r.rootId as string) : preset.defaultRoot;
  } else if (BLAST_PRESETS[0].nodes.some((n) => n.id === r.rootId)) {
    out.rootId = r.rootId as string;
  }
  if (typeof r.batchSize === "number" && Number.isFinite(r.batchSize)) {
    out.batchSize = Math.min(BATCH_MAX, Math.max(BATCH_MIN, Math.round(r.batchSize)));
  }
  if (CADENCE_PROFILES.some((c) => c.id === r.profileId)) out.profileId = r.profileId as string;
  if (JS_SCOPE_SCENARIOS.some((s) => s.id === r.scenarioId)) out.scenarioId = r.scenarioId as string;
  const custom = r.profileId === CUSTOM_PROFILE_ID ? sanitizeCustomProfile(r.custom) : undefined;
  if (custom) {
    out.custom = custom;
    out.profileId = CUSTOM_PROFILE_ID;
  }
  return out;
}
