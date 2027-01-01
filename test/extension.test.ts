import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";

interface Badge { id: string; textContent: string; style: { cssText: string }; remove(): void }
type Listener = (changes: Record<string, { newValue?: unknown }>, area: string) => void;

/** One or more GitHub tabs and the popup, sharing the extension's storage as Chrome does. */
function chromeWith(...tabs: string[][]) {
  const stored: Record<string, unknown> = {};
  const listeners: Listener[] = [];
  const chrome = {
    storage: {
      local: {
        get: async (key: string) => (key in stored ? { [key]: stored[key] } : {}),
        set: async (values: Record<string, unknown>) => {
          Object.assign(stored, values);
          for (const listen of listeners) listen(Object.fromEntries(Object.entries(values).map(([k, newValue]) => [k, { newValue }])), "local");
        },
      },
      onChanged: { addListener: (listen: Listener) => listeners.push(listen) },
    },
  };
  const pages = tabs.map((links) => {
    const badges: Badge[] = [];
    const document = {
      querySelectorAll: () => links.map((href) => ({ href })),
      getElementById: (id: string) => badges.find((b) => b.id === id) ?? null,
      createElement: () => {
        const badge: Badge = { id: "", textContent: "", style: { cssText: "" }, remove: () => void badges.splice(badges.indexOf(badge), 1) };
        return badge;
      },
      body: { appendChild: (badge: Badge) => badges.push(badge) },
      addEventListener: () => {},
    };
    runInContext(readFileSync("plugin/content.js", "utf8"), createContext({ chrome, document, URL }));
    return badges;
  });
  let click = async () => {};
  const document = { getElementById: () => ({ addEventListener: (_: string, run: () => Promise<void>) => (click = run) }) };
  runInContext(readFileSync("plugin/popup.js", "utf8"), createContext({ chrome, document }));
  return { pages, toggle: () => click() };
}

const settled = () => new Promise((resolve) => setTimeout(resolve));
const text = (badges: Badge[]) => badges.map((b) => b.textContent);

describe("README badge", () => {
  it("counts each repository once and no page or upload of GitHub itself", async () => {
    const { pages } = chromeWith([
      "https://github.com/Ada/tool",
      "https://github.com/ada/tool.git",
      "https://github.com/ada/tool/issues/1",
      "https://github.com/bo/other#readme",
      "https://github.com/user-attachments/files/123/report.pdf",
      "https://github.com/codespaces/new?repo=1",
      "https://github.com/advisories/GHSA-xxxx-yyyy-zzzz",
      "https://github.com/ada",
    ]);
    await settled();
    expect(text(pages[0])).toEqual(["code-pulse-ext · 2 linked repositories"]);
  });

  it("the switch in the popup works in every open tab", async () => {
    const link = ["https://github.com/ada/tool"];
    const { pages, toggle } = chromeWith(link, link);
    await settled();
    await toggle();
    expect(pages.map(text)).toEqual([[], []]);
    await toggle();
    expect(pages.map(text)).toEqual([["code-pulse-ext · 1 linked repository"], ["code-pulse-ext · 1 linked repository"]]);
  });
});
