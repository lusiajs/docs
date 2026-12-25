import { describe, expect, test } from "bun:test";
import { lusiaMarkRanges } from "../../src/editor/lang/marks.ts";

const SOURCE = `<script>\nconst n = 1;\n</script>\n<IF {n > 0}>\n  <Badge onclick={go} bind-value={n} />\n</IF>\n<p animate={fade}>x</p>\n`;

/** The text under each mark, with its class, for the markup part of the sample. */
function marked(source: string): Array<[string, string]> {
  return lusiaMarkRanges(source).map((range) => {
    const mark = range.value.spec.class as string;
    return [mark, source.slice(range.from, range.to)];
  });
}

describe("lusiaMarkRanges", () => {
  const marks = marked(SOURCE);

  test("marks the flow tag names, not the brackets", () => {
    expect(marks).toContainEqual(["lusia-flow", "IF"]);
  });

  test("marks components by their capital name", () => {
    expect(marks).toContainEqual(["lusia-component", "Badge"]);
  });

  test("marks events, bind-value and animate attributes", () => {
    expect(marks).toContainEqual(["lusia-event", "onclick"]);
    expect(marks).toContainEqual(["lusia-bind", "bind-value"]);
    expect(marks).toContainEqual(["lusia-animate", "animate"]);
  });

  test("marks RENDER and CONTENT_AT as flow tags", () => {
    const flow = marked(`<RENDER {view}></RENDER>\n<CONTENT_AT>\n</CONTENT_AT>`);
    expect(flow).toContainEqual(["lusia-flow", "RENDER"]);
    expect(flow).toContainEqual(["lusia-flow", "CONTENT_AT"]);
  });

  test("marks class:NAME and style:NAME attributes like on:NAME", () => {
    const attrs = marked(`<p class:w-1/2={half} style:--gap={g}>x</p>`);
    expect(attrs).toContainEqual(["lusia-event", "class:w-1/2"]);
    expect(attrs).toContainEqual(["lusia-event", "style:--gap"]);
  });

  test("highlights TypeScript inside {...}, and not the script", () => {
    expect(marks.some(([, text]) => text === ">")).toBe(true);
    expect(marks.some(([, text]) => text === "const")).toBe(false);
  });

  test("skips flow names that are not component tags", () => {
    expect(
      marks.some(([className, text]) => className === "lusia-component" && text === "IF"),
    ).toBe(false);
  });
});
