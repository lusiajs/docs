export function escapeCell(text: string): string {
  return text.replaceAll("|", "\\|");
}

export function tableRow(cells: string[]): string {
  return `| ${cells.map(escapeCell).join(" | ")} |`;
}

export function tableHeader(columns: string[]): string[] {
  return [tableRow(columns), tableRow(columns.map(() => "---"))];
}

/** The longest run of backticks in `text`. */
function longestBacktickRun(text: string): number {
  let longest = 0;
  for (const run of text.matchAll(/`+/g)) longest = Math.max(longest, run[0].length);
  return longest;
}

/** A code span per CommonMark: the fence is longer than any backtick run in the text. */
export function codeSpan(text: string): string {
  const fence = "`".repeat(longestBacktickRun(text) + 1);
  const padding = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return `${fence}${padding}${text}${padding}${fence}`;
}

export function linkTo(label: string, target: string): string {
  return `[${label}](${target})`;
}
