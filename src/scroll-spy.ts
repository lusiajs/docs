import { EVENT, keepRunning, listen, type Stop } from "lusiajs";
import { READER_EVENTS } from "./hash-scroll.ts";
import { currentLinks, setCurrentLinks } from "./sidebar-follow.ts";

// The CSS selectors of the page's section and demo targets. Each target's id matches the hash of a sidebar link.
export interface SpyTargets {
  sections: string;
  demos?: string;
}

interface Spy {
  sections: HTMLElement[];
  demos: HTMLElement[];
  visible: Set<HTMLElement>;
  atBottom: boolean;
  landingLine: number;
  held: boolean;
  linksById: Map<string, HTMLAnchorElement[]>;
}

// Runs while a page with a #sidebar is attached. The signal stops every view listener.
export function initScrollSpy(signal: AbortSignal, targets: SpyTargets): void {
  const sections = queryAll(targets.sections);
  const linksById = groupLinksById(document.querySelector<HTMLElement>("#sidebar")!);
  const spy: Spy = {
    sections,
    demos: [],
    visible: new Set(),
    atBottom: false,
    landingLine: readLandingLine(sections[0]),
    held: holdsAddress(linksById),
    linksById,
  };
  watchAddress(spy, signal);
  const stops = watchTargets(spy);
  const observer = targets.demos ? watchDemos(spy, targets.demos, stops) : null;
  const end = document.querySelector<HTMLElement>("[data-spy-end]");
  if (end) {
    keepRunning(() => {
      stops.push(
        listen(end, EVENT.VIEW, ({ in: isIn }) => {
          spy.atBottom = isIn;
          activate(spy);
        }),
      );
    });
  }
  signal.addEventListener("abort", () => {
    observer?.disconnect();
    for (const stop of stops) stop();
  });
  activate(spy);
}

// Each target reports when it enters or leaves the screen. The sections are in the page when it attaches.
function watchTargets(spy: Spy): Stop[] {
  const stops: Stop[] = [];
  keepRunning(() => {
    for (const target of spy.sections) stops.push(watchTarget(spy, target));
  });
  return stops;
}

// A target counts from the landing line down, so a clicked section is the one under it.
function watchTarget(spy: Spy, target: HTMLElement): Stop {
  return listen(
    target,
    EVENT.VIEW,
    ({ in: isIn }) => {
      setVisible(spy.visible, target, isIn);
      activate(spy);
    },
    { margin: { top: spy.landingLine }, amount: 0 },
  );
}

// The screen line a clicked section lands on: the page's scroll padding plus its scroll margin.
function readLandingLine(section: HTMLElement | undefined): number {
  const padding = readPx(getComputedStyle(document.documentElement).scrollPaddingTop);
  const margin = section ? readPx(getComputedStyle(section).scrollMarginTop) : 0;
  return padding + margin;
}

function readPx(value: string): number {
  const px = Number.parseFloat(value);
  return Number.isNaN(px) ? 0 : px;
}

// A click on a sidebar link holds its mark. A reader scroll releases it.
// The next view change marks again.
function watchAddress(spy: Spy, signal: AbortSignal): void {
  const hold = (): void => {
    spy.held = holdsAddress(spy.linksById);
  };
  const release = (): void => {
    spy.held = false;
  };
  for (const type of ["locationchange", "popstate"]) {
    window.addEventListener(type, hold, { signal });
  }
  for (const type of READER_EVENTS) {
    window.addEventListener(type, release, { passive: true, signal });
  }
}

// True when the address names a sidebar link, so that link stays marked.
function holdsAddress(linksById: Map<string, HTMLAnchorElement[]>): boolean {
  if (!location.hash) return false;
  return linksById.has(decodedHash());
}

function decodedHash(): string {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return location.hash.slice(1);
  }
}

// Demos mount after the page attaches, so each one is watched when it appears. The list stays in page order.
function watchDemos(spy: Spy, selector: string, stops: Stop[]): MutationObserver {
  const watchNew = (): void => {
    for (const demo of queryAll(selector)) {
      if (spy.demos.includes(demo)) continue;
      spy.demos.push(demo);
      keepRunning(() => {
        stops.push(watchTarget(spy, demo));
      });
    }
    spy.demos.sort(inPageOrder);
  };
  watchNew();
  const observer = new MutationObserver(watchNew);
  observer.observe(document.body, { childList: true, subtree: true });
  return observer;
}

function inPageOrder(first: HTMLElement, second: HTMLElement): number {
  return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

function setVisible(visible: Set<HTMLElement>, target: HTMLElement, isIn: boolean): void {
  if (isIn) visible.add(target);
  else visible.delete(target);
}

function queryAll(selector: string): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(selector)];
}

// The first visible target in page order, or the last one when the page is scrolled to its end.
function current(
  targets: HTMLElement[],
  visible: Set<HTMLElement>,
  atBottom: boolean,
): HTMLElement | undefined {
  const shown = targets.filter((target) => visible.has(target));
  return atBottom ? shown.at(-1) : shown[0];
}

function groupLinksById(sidebar: HTMLElement): Map<string, HTMLAnchorElement[]> {
  const map = new Map<string, HTMLAnchorElement[]>();
  for (const link of sidebar.querySelectorAll<HTMLAnchorElement>("a")) {
    const id = link.hash.slice(1);
    map.set(id, [...(map.get(id) ?? []), link]);
  }
  return map;
}

// A demo counts only inside the current section, so the sidebar never marks a demo from another one.
function nestedDemo(
  section: HTMLElement | undefined,
  demo: HTMLElement | undefined,
): HTMLElement | undefined {
  return section && demo && section.contains(demo) ? demo : undefined;
}

function activate(spy: Spy): void {
  if (spy.held) return;
  const section = current(spy.sections, spy.visible, spy.atBottom);
  const demo = nestedDemo(section, current(spy.demos, spy.visible, spy.atBottom));
  const links = [...linksFor(spy, section), ...linksFor(spy, demo)];
  if (sameItems(links, currentLinks())) return;
  setCurrentLinks(links);
}

function linksFor(spy: Spy, target: HTMLElement | undefined): HTMLAnchorElement[] {
  return target ? (spy.linksById.get(target.id) ?? []) : [];
}

function sameItems<T>(before: T[], after: T[]): boolean {
  return before.length === after.length && before.every((item, index) => item === after[index]);
}
