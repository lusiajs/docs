import { resolveName, type EditorFile } from "../editor/files.ts";

/** The prefix of a live module name in the frame's import map. */
export const MODULE_PREFIX = "@live/";

// Matches `from "./Name"` and `import("../Name")`. Specifiers are resolved against the importing file.
const RELATIVE_IMPORT = /(\bfrom\s*|\bimport\s*\(\s*)(["'])(\.\.?\/[^"'\n]+)\2/g;

export interface BrokenImport {
  specifier: string;
  line: number;
}

/** The imports in `fromName` that name no file in `names`. Lines start at 1. */
export function findBrokenImports(
  source: string,
  fromName: string,
  names: ReadonlySet<string>,
): BrokenImport[] {
  const broken: BrokenImport[] = [];
  for (const match of source.matchAll(RELATIVE_IMPORT)) {
    const specifier = match[3] ?? "";
    if (names.has(resolveName(fromName, specifier))) continue;
    const line = source.slice(0, match.index).split("\n").length;
    broken.push({ specifier, line });
  }
  return broken;
}

/** Points each import of `fromName` at the module name of the file it names. Other imports are kept. */
export function linkImports(code: string, fromName: string, names: ReadonlySet<string>): string {
  return code.replace(RELATIVE_IMPORT, (whole, lead: string, quote: string, specifier: string) => {
    const target = resolveName(fromName, specifier);
    return names.has(target) ? `${lead}${quote}${MODULE_PREFIX}${target}${quote}` : whole;
  });
}

/** The files that `file` imports by name. A self-import is left out. */
function importedNames(file: EditorFile): string[] {
  const names: string[] = [];
  for (const match of file.code.matchAll(RELATIVE_IMPORT)) {
    const target = resolveName(file.name, match[3] ?? "");
    if (target !== file.name) names.push(target);
  }
  return names;
}

/** Adds `start` and every file it reaches through imports to `reached`. */
function markReached(
  start: string,
  edges: ReadonlyMap<string, readonly string[]>,
  reached: Set<string>,
): void {
  const pending = [start];
  while (pending.length > 0) {
    const name = pending.pop() ?? "";
    if (reached.has(name)) continue;
    reached.add(name);
    pending.push(...(edges.get(name) ?? []));
  }
}

/**
 * The files that a live demo mounts. Each .lusia file that nothing imports is a root. Then every
 * .lusia file that no root reaches becomes a root too, the first in file order, so an import
 * cycle still has one.
 */
export function rootNames(files: readonly EditorFile[]): string[] {
  const edges = new Map(files.map((file) => [file.name, importedNames(file)]));
  const imported = new Set([...edges.values()].flat());
  const roots = files
    .filter((file) => file.name.endsWith(".lusia") && !imported.has(file.name))
    .map((file) => file.name);
  const reached = new Set<string>();
  for (const root of roots) markReached(root, edges, reached);
  for (const file of files) {
    if (!file.name.endsWith(".lusia") || reached.has(file.name)) continue;
    roots.push(file.name);
    markReached(file.name, edges, reached);
  }
  return roots;
}
