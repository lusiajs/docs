import { describe, expect, test } from "bun:test";
import { guideCrumbs, referenceCrumbs } from "./crumbs.ts";

describe("guideCrumbs", () => {
  test("names the Guide, the group, then the section", () => {
    expect(guideCrumbs("Variables", "reactivity-overview", "Variables in the DOM")).toEqual([
      { label: "Guide", href: "/guide" },
      { label: "Variables", href: "/guide#reactivity-overview" },
      { label: "Variables in the DOM", code: true },
    ]);
  });
});

describe("referenceCrumbs", () => {
  test("names the Reference, the kind, then the entry, and the back link leaves the grid", () => {
    expect(referenceCrumbs("Function", "props()")).toEqual([
      { label: "Reference", href: "/reference", back: true },
      { label: "Function" },
      { label: "props()", code: true },
    ]);
  });
});
