import type { ApiEntry, ApiGroup, ApiKind } from "lusiajs/api";

export const KIND_ORDER: ApiKind[] = ["function", "type", "markup", "style", "value"];

export const KIND_TITLES: Record<ApiKind, string> = {
  function: "Functions",
  type: "Types",
  markup: "Markup",
  style: "Styles",
  value: "Values",
};

export const GROUP_ORDER: ApiGroup[] = [
  "basics",
  "reactivity",
  "events",
  "flow",
  "components",
  "styling",
  "motion",
  "routing",
  "testing",
];

export const GROUP_TITLES: Record<ApiGroup, string> = {
  basics: "Basics",
  reactivity: "Reactivity",
  events: "Events",
  flow: "Flow",
  components: "Components",
  styling: "Styling",
  motion: "Motion",
  routing: "Routing",
  testing: "Testing",
};

export function entriesOfKind(entries: ApiEntry[], kind: ApiKind): ApiEntry[] {
  return entries.filter((entry) => entry.kind === kind);
}

export function entriesOfGroup(entries: ApiEntry[], group: ApiGroup): ApiEntry[] {
  return entries.filter((entry) => entry.group === group);
}

export function orderedEntries(entries: ApiEntry[]): ApiEntry[] {
  return KIND_ORDER.flatMap((kind) =>
    GROUP_ORDER.flatMap((group) =>
      entries.filter((entry) => entry.kind === kind && entry.group === group),
    ),
  );
}
