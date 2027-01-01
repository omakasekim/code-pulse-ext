import { describe, expect, it } from "vitest";
import { buildImportGraph, importedPaths, resolveImport } from "../src/core/importGraph";

describe("import scanner", () => {
  it("finds every form of import and nothing in comments, strings or templates", () => {
    const source = `
      import a from "./a"; import './b.css'; import type { T } from "./t";
      export * from '../c'; export { x } from "./x";
      const d = await import(/* webpackChunkName: "d" */ "./d");
      const e = require("./e"); const quote = /["'\`]/; const f = require('./f');
      // import no from "./no1"
      /* require("./no2") */
      const s = "import x from './no3'"; const t = \`require("./no4")\`;
      obj.require("./no5"); require("./no6/" + name);
    `;
    expect(importedPaths(source)).toEqual(["./a", "./b.css", "./t", "../c", "./x", "./d", "./e", "./f"]);
  });

  it("stays fast on hostile input", () => {
    const start = performance.now();
    for (const s of ["/*", "import/**/", "import(", "require(\n//a", 'from"', "import(/**/ ", "=/[", "=/a\\"]) importedPaths(s.repeat(100_000));
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it("resolves like TypeScript and Node do", () => {
    const files = new Set(["src/a.ts", "src/ui/index.tsx", "index.js", "src/b.js", "src/b.ts"]);
    expect(resolveImport("src/ui/x.ts", "../a.js", files)).toBe("src/a.ts");
    expect(resolveImport("src/a.ts", "./ui", files)).toBe("src/ui/index.tsx");
    expect(resolveImport("src/a.ts", "..", files)).toBe("index.js");
    expect(resolveImport("src/a.ts", "./b.js", files)).toBe("src/b.js");
    expect(resolveImport("src/a.ts", "../../out", files)).toBeNull();
    expect(resolveImport("src/a.ts", "react", files)).toBeNull();
  });

  it("finds declaration files behind a .js import", () => {
    const files = new Set(["types.d.ts", "esm.d.mts", "view.jsx", "old.ts"]);
    expect(resolveImport("a.ts", "./types.js", files)).toBe("types.d.ts");
    expect(resolveImport("a.ts", "./esm.mjs", files)).toBe("esm.d.mts");
    expect(resolveImport("a.ts", "./view.js", files)).toBe("view.jsx");
    expect(resolveImport("a.ts", "./old.jsx", files)).toBe("old.ts");
  });

  it("a change in a script and in the declaration file beside it both reach the importer", () => {
    const graph = buildImportGraph(new Map([["x.js", ""], ["x.d.ts", ""], ["y.mjs", ""], ["y.d.mts", ""], ["a.ts", 'import "./x"; import "./y.mjs"']]));
    expect(graph.edges.map((e) => e.from).sort()).toEqual(["x.d.ts", "x.js", "y.d.mts", "y.mjs"]);
    expect(graph.unresolved).toBe(0);
  });

  it("points edges from the imported file to the importer and counts what it did not follow", () => {
    const graph = buildImportGraph(new Map([["a.ts", 'import "react"; import "./style.css"'], ["b.ts", 'import "./a"']]));
    expect(graph.edges).toEqual([{ from: "a.ts", to: "b.ts" }]);
    expect(graph).toMatchObject({ bare: 1, unresolved: 1 });
  });
});
