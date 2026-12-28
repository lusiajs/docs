import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { api } from "lusiajs/api";
import { guideOnly } from "../src/feature-coverage.ts";
import { featureSources, features } from "../src/features.ts";

const FEATURE_DIR = "src/components/features";
const FIX = "Add it to a card's covers in src/features.ts, or to guideOnly in src/feature-coverage.ts.";

// Lists every API id that a card or guideOnly must cover, with each problem as one line.
function coverageProblems(): string[] {
  const apiIds = new Set(api.map((entry) => entry.id));
  const documentedIds = api.filter((entry) => entry.kind !== "type").map((entry) => entry.id);
  const listedIds = [...features.flatMap((feature) => feature.covers), ...guideOnly];
  const listedCount = new Map<string, number>();
  for (const id of listedIds) listedCount.set(id, (listedCount.get(id) ?? 0) + 1);

  const problems: string[] = [];
  for (const id of documentedIds) {
    if (!listedCount.has(id)) {
      problems.push(`Missing: "${id}" is in lusiajs/api but on no card and not in guideOnly. ${FIX}`);
    }
  }
  for (const [id, count] of listedCount) {
    if (!apiIds.has(id)) {
      problems.push(`Unknown: "${id}" is listed but is not an id in lusiajs/api.`);
    } else if (count > 1) {
      problems.push(`Twice: "${id}" is listed ${count} times. Keep it on exactly one card or in guideOnly.`);
    }
  }
  return problems;
}

describe("Home features", () => {
  test("there are ten features in order", () => {
    expect(features.map((feature) => feature.number)).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "08",
      "09",
      "10",
    ]);
    expect(features.map((feature) => feature.key)).toEqual([
      "motion",
      "scroll",
      "updates",
      "flow",
      "tree",
      "scoped",
      "loading",
      "portal",
      "start",
      "dev",
    ]);
    expect(Object.keys(featureSources).sort()).toEqual(
      features.map((feature) => feature.key).sort(),
    );
  });

  test.each(Object.entries(featureSources))("%s shows its demo's real source", (_, source) => {
    const onDisk = readFileSync(`${FEATURE_DIR}/${source.file}`, "utf8");
    expect(source.code).toBe(onDisk);
  });

  test("every non-type API id is on exactly one card or in guideOnly", () => {
    const problems = coverageProblems();
    if (problems.length > 0) throw new Error(problems.join("\n"));
  });
});
