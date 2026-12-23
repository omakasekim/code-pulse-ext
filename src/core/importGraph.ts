/** Finds which project files import which, from relative import paths. Pure: the caller reads the files. */

const GAP = String.raw`(?:\s|\/\*(?:[^*]|\*(?!\/))*\*\/|\/\/[^\n]*\n)*`;
// Comments, templates and other strings are matched first so that import-like text inside them is passed over.
const TOKENS = new RegExp(
  [
    String.raw`\/\*(?:[^*]|\*(?!\/))*(?:\*\/|$)`,
    String.raw`\/\/[^\n]*`,
    // A regular expression literal, which may contain quotes: told from a division by what stands before it. The lengths
    // are bounded so that a line of unfinished ones does not take quadratic time.
    String.raw`(?<=[=(,:;!&|?{}\[\n>] ?|return )\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\n]){0,300}\]|[^/\\\n\[]){1,1000}\/`,
    "`(?:\\\\[\\s\\S]|[^`\\\\])*(?:`|$)",
    String.raw`(?<![\w$.#])(?:from|import)${GAP}(["'])((?:\\.|(?!\1)[^\\\n])*)\1`,
    // A path that is put together with + is not known here.
    String.raw`(?<![\w$.#])(?:import|require)${GAP}\(${GAP}(["'])((?:\\.|(?!\3)[^\\\n])*)\3(?=${GAP}[,)])`,
    String.raw`"(?:\\.|[^"\\\n])*"?`,
    String.raw`'(?:\\.|[^'\\\n])*'?`,
  ].join("|"),
  "g"
);

export function importedPaths(source: string): string[] {
  const found = new Set<string>();
  for (const m of source.matchAll(TOKENS)) {
    const path = m[2] ?? m[4];
    if (path) found.add(path);
  }
  return [...found];
}

export const SOURCE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const EXTENSIONS = [".ts", ".tsx", ".d.ts", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"];
// TypeScript lets "./a.js" mean "./a.ts".
const WRITTEN_AS: Record<string, string[]> = { ".js": [".ts", ".tsx"], ".jsx": [".tsx"], ".mjs": [".mts"], ".cjs": [".cts"] };

function join(folder: string, path: string): string | null {
  const parts = folder === "" ? [] : folder.split("/");
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part !== "..") parts.push(part);
    else if (parts.pop() === undefined) return null;
  }
  return parts.join("/");
}

export function resolveImport(from: string, path: string, files: ReadonlySet<string>): string | null {
  if (!/^\.\.?(?:\/|$)/.test(path)) return null;
  const target = join(from.split("/").slice(0, -1).join("/"), path.replace(/[?#].*$/, ""));
  if (target === null) return null;
  const candidates = /\/$|(?:^|\/)\.\.?$/.test(path) ? [] : [target, ...EXTENSIONS.map((e) => target + e)];
  const ext = /\.[cm]?jsx?$/.exec(target)?.[0];
  if (ext) candidates.push(...(WRITTEN_AS[ext] ?? []).map((e) => target.slice(0, -ext.length) + e));
  candidates.push(...EXTENSIONS.map((e) => (target ? `${target}/index${e}` : `index${e}`)));
  return candidates.find((c) => files.has(c)) ?? null;
}

export interface ImportGraph {
  nodes: Array<{ id: string; owner: string }>;
  /** From the imported file to the file that imports it: the direction in which a change spreads. */
  edges: Array<{ from: string; to: string }>;
  /** Relative imports that match no source file, such as styles or generated files. */
  unresolved: number;
  /** Imports by bare name: packages, and path aliases such as "@/x", which are not followed. */
  bare: number;
}

export function buildImportGraph(sources: ReadonlyMap<string, string>): ImportGraph {
  const files = new Set(sources.keys());
  const graph: ImportGraph = { nodes: [...files].map((id) => ({ id, owner: id })), edges: [], unresolved: 0, bare: 0 };
  for (const [file, source] of sources) {
    for (const path of importedPaths(source)) {
      const target = resolveImport(file, path, files);
      if (target) graph.edges.push({ from: target, to: file });
      else if (path.startsWith(".")) graph.unresolved++;
      else graph.bare++;
    }
  }
  return graph;
}
