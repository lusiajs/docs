import { describe, expect, test } from "bun:test";
import { codeSpan } from "../../scripts/ai-docs/markdown.ts";

describe("codeSpan", () => {
  test("wraps plain text in one backtick", () => {
    expect(codeSpan("props")).toBe("`props`");
  });

  test("uses a longer fence when the text has backticks", () => {
    expect(codeSpan("a `b` c")).toBe("``a `b` c``");
  });

  test("uses a fence longer than the longest backtick run", () => {
    expect(codeSpan("a ``b`` c")).toBe("```a ``b`` c```");
  });

  test("pads with spaces when the text starts with a backtick", () => {
    expect(codeSpan("`$name` is a prop")).toBe("`` `$name` is a prop ``");
  });

  test("pads with spaces when the text ends with a backtick", () => {
    expect(codeSpan("use `x`")).toBe("`` use `x` ``");
  });
});
