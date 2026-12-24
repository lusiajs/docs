// A text range [start, end) that matched the query.
export type Range = [number, number];

export interface Field {
  text: string;
  lower: string;
}

export interface Hit {
  score: number;
  ranges: Range[];
}

export interface Part {
  text: string;
  hit: boolean;
}

const SUBSEQUENCE_BASE = 20;
const SUBSEQUENCE_MAX_SPAN = 3;
// Below every other kind: a substring scores 50 or more, a letter match at least 1.
const TYPO_SCORE = 0.5;
const TYPO_MIN_LENGTH = 4;
const WORD = /[a-z0-9]+/g;

export function field(text: string): Field {
  return { text, lower: text.toLowerCase() };
}

// Best match of one query token in a field. Exact and prefix matches score highest, then word starts,
// then plain substrings, then letters found in order (fuzzy), then a word with one typo.
export function matchToken(target: Field, token: string): Hit | undefined {
  const at = target.lower.indexOf(token);
  if (at >= 0) return substringHit(target.lower, token, at);
  return subsequenceHit(target.lower, token) ?? typoHit(target.lower, token);
}

// A word that differs from the token by one letter. Only for tokens of 4 letters or more.
function typoHit(lower: string, token: string): Hit | undefined {
  if (token.length < TYPO_MIN_LENGTH) return undefined;
  for (const word of lower.matchAll(WORD)) {
    if (withinOneEdit(word[0], token)) {
      return { score: TYPO_SCORE, ranges: [[word.index, word.index + word[0].length]] };
    }
  }
  return undefined;
}

// True when `a` and `b` differ by one wrong, missing, extra or swapped letter.
export function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let at = 0;
  while (at < a.length && at < b.length && a[at] === b[at]) at++;
  const restA = a.slice(at);
  const restB = b.slice(at);
  if (a.length === b.length) {
    return restA.slice(1) === restB.slice(1) || isSwap(restA, restB);
  }
  if (a.length > b.length) return restA.slice(1) === restB;
  return restA === restB.slice(1);
}

function isSwap(a: string, b: string): boolean {
  return a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2);
}

function substringHit(lower: string, token: string, at: number): Hit {
  const ranges: Range[] = [[at, at + token.length]];
  if (at === 0 && lower.length === token.length) return { score: 100, ranges };
  if (at === 0) return { score: 90, ranges };
  if (isWordStart(lower, at)) return { score: 70, ranges };
  return { score: 50, ranges };
}

function subsequenceHit(lower: string, token: string): Hit | undefined {
  const positions: number[] = [];
  let from = 0;
  for (const char of token) {
    const at = lower.indexOf(char, from);
    if (at < 0) return undefined;
    positions.push(at);
    from = at + 1;
  }
  const span = positions[positions.length - 1]! - positions[0]! + 1;
  if (span > token.length * SUBSEQUENCE_MAX_SPAN) return undefined;
  const score = Math.max(1, SUBSEQUENCE_BASE - (span - token.length));
  return { score, ranges: positionsToRanges(positions) };
}

function isWordStart(lower: string, at: number): boolean {
  return at === 0 || !/[a-z0-9]/.test(lower[at - 1]!);
}

function positionsToRanges(positions: number[]): Range[] {
  const ranges: Range[] = [];
  for (const at of positions) {
    const last = ranges[ranges.length - 1];
    if (last && last[1] === at) last[1] = at + 1;
    else ranges.push([at, at + 1]);
  }
  return ranges;
}

// Sorts the ranges and joins the ones that touch or overlap.
export function mergeRanges(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged: Range[] = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

// Cuts the text into parts, marking the ranges that matched. The ranges must be merged and sorted.
export function toParts(text: string, ranges: Range[]): Part[] {
  const parts: Part[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) parts.push({ text: text.slice(at, start), hit: false });
    parts.push({ text: text.slice(start, end), hit: true });
    at = end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), hit: false });
  return parts;
}
