import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { api } from "lusiajs/api";
import { chromium, type Browser, type Page } from "playwright";
import {
  BUILD_TIMEOUT_MS,
  TEST_TIMEOUT_MS,
  openSitePage,
  serveSite,
  type SiteServer,
} from "./serve.ts";

// The counts come from the same api the Reference shows, so a new framework release keeps them true.
const TOTAL_ENTRIES = api.length;
const KIND_ORDER = ["function", "markup", "style", "value", "type"];
const KIND_LINKS = KIND_ORDER.map((kind) => api.filter((entry) => entry.kind === kind).length);
const FUNCTION_ENTRIES = KIND_LINKS[0] ?? 0;
const SHOWN_CARDS = "[data-ref-entry]:not([hidden])";

const launch = await chromium
  .launch({ executablePath: process.env.LUSIA_CHROMIUM || undefined })
  .then((browser) => ({ browser, reason: "" }))
  .catch((error: Error) => ({ browser: null, reason: error.message.split("\n")[0] }));
const browser: Browser | null = launch.browser;
const suite = browser ? describe : describe.skip;

let site: SiteServer | undefined;

beforeAll(async () => {
  if (browser) site = await serveSite();
}, BUILD_TIMEOUT_MS);

afterAll(async () => {
  await browser?.close();
  site?.close();
});

async function open(path: string): Promise<Page> {
  const page = await openSitePage(browser!);
  await page.goto(`${site!.base}${path}`);
  return page;
}

async function waitForCards(page: Page): Promise<void> {
  await page.waitForFunction(
    (total) => document.querySelectorAll("[data-ref-entry]").length === total,
    TOTAL_ENTRIES,
    { timeout: 15_000 },
  );
}

async function waitForCount(page: Page, text: string): Promise<void> {
  await page.waitForFunction(
    (expected) => document.querySelector("[data-ref-count]")?.textContent === expected,
    text,
    { timeout: 5_000 },
  );
}

async function openReference(): Promise<Page> {
  const page = await open("/reference");
  await waitForCards(page);
  await waitForCount(page, `${TOTAL_ENTRIES} entries`);
  return page;
}

async function countText(page: Page): Promise<string> {
  return (await page.locator("[data-ref-count]").textContent())?.trim() ?? "";
}

function visibleCards(page: Page) {
  return page.locator(SHOWN_CARDS);
}

suite("Reference page after the lazy mount", () => {
  test(
    "shows every card and group, with the exact count",
    async () => {
      const page = await openReference();
      expect(await page.locator("[data-ref-group]:not([hidden])").count()).toBe(5);
      expect(await page.locator("[data-ref-group][hidden]").count()).toBe(0);
      expect(await page.locator("[data-ref-empty]").isVisible()).toBe(false);
      expect(await countText(page)).toBe(`${TOTAL_ENTRIES} entries`);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "lists the five kind groups in the sidebar with every link",
    async () => {
      const page = await openReference();
      const groups = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("#sidebar [data-group]")]
          .filter((group) => !group.hidden)
          .map((group) => ({
            kind: group.dataset.group,
            links: group.querySelectorAll("a").length,
          })),
      );
      expect(groups.map((group) => group.kind)).toEqual([
        "function",
        "markup",
        "style",
        "value",
        "type",
      ]);
      expect(groups.map((group) => group.links)).toEqual(KIND_LINKS);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "filters the cards by text and counts the matches",
    async () => {
      const page = await openReference();
      await page.fill("#ref-filter", "variable");
      await page.waitForFunction(
        (total) =>
          document.querySelector("[data-ref-count]")?.textContent?.endsWith(` of ${total} entries`),
        TOTAL_ENTRIES,
        { timeout: 5_000 },
      );
      const shown = await page.evaluate(() => {
        const cards = [...document.querySelectorAll<HTMLElement>("[data-ref-entry]:not([hidden])")];
        return {
          count: cards.length,
          all: cards.every((card) => (card.dataset.search ?? "").includes("variable")),
        };
      });
      expect(shown.all).toBe(true);
      expect(shown.count).toBeGreaterThan(0);
      expect(shown.count).toBeLessThan(TOTAL_ENTRIES);
      expect(await countText(page)).toBe(`${shown.count} of ${TOTAL_ENTRIES} entries`);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "filters by the function chip and toggles it off",
    async () => {
      const page = await openReference();
      await page.fill("#ref-filter", "");
      const chip = page.locator('[data-ref-kind="function"]');
      await chip.click();
      const shown = await page.evaluate(() => {
        const cards = [...document.querySelectorAll<HTMLElement>("[data-ref-entry]:not([hidden])")];
        return {
          count: cards.length,
          all: cards.every((card) => card.dataset.kind === "function"),
        };
      });
      expect(shown.all).toBe(true);
      expect(shown.count).toBe(FUNCTION_ENTRIES);
      expect(await countText(page)).toBe(`${FUNCTION_ENTRIES} of ${TOTAL_ENTRIES} entries`);
      await chip.click();
      expect(await visibleCards(page).count()).toBe(TOTAL_ENTRIES);
      expect(await countText(page)).toBe(`${TOTAL_ENTRIES} entries`);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "shows the empty state and clears the filters",
    async () => {
      const page = await openReference();
      await page.fill("#ref-filter", "zzz-no-match");
      await page.locator("[data-ref-empty]").waitFor({ state: "visible" });
      await page.locator("[data-ref-clear]").click();
      expect(await visibleCards(page).count()).toBe(TOTAL_ENTRIES);
      expect(await page.locator("[data-ref-empty]").isVisible()).toBe(false);
      expect(await page.locator("#ref-filter").inputValue()).toBe("");
      expect(await countText(page)).toBe(`${TOTAL_ENTRIES} entries`);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "copies the anchor of a card that mounted lazily",
    async () => {
      const page = await openSitePage(browser!);
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async (text: string) => {
              (window as unknown as { __copied?: string }).__copied = text;
            },
          },
        });
      });
      await page.goto(`${site!.base}/reference#attach`);
      await page.waitForSelector("#attach .ref-anchor");
      await page.locator("#attach .ref-anchor").click();
      await page.waitForFunction(
        () =>
          document.querySelector("#attach .ref-anchor .material-symbols-rounded")?.textContent ===
          "check",
        undefined,
        { timeout: 5_000 },
      );
      const copied = await page.evaluate(
        () => (window as unknown as { __copied?: string }).__copied,
      );
      expect(copied?.endsWith("#attach")).toBe(true);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "shows only the deep-linked card in detail view",
    async () => {
      const page = await open("/reference#variable");
      await page.waitForSelector("#variable");
      await page.waitForTimeout(500);
      const result = await page.evaluate(() => {
        const target = document.getElementById("variable");
        return {
          exists: target !== null,
          top: target?.getBoundingClientRect().top ?? -1,
          hash: location.hash,
        };
      });
      expect(result.exists).toBe(true);
      expect(result.top).toBeGreaterThanOrEqual(0);
      // Below the topbar and the beta banner, which sit above the page.
      expect(result.top).toBeLessThan(300);
      expect(result.hash).toBe("#variable");
      expect(await page.locator("[data-ref-grid]").isVisible()).toBe(false);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "opens an entry from its tile and returns with Back",
    async () => {
      const page = await openReference();
      await page.locator('a[data-ref-entry="variable"]').click();
      await page.waitForFunction(() => location.hash === "#variable");
      expect(await page.locator("[data-ref-grid]").isVisible()).toBe(false);
      expect(await page.locator("#variable").isVisible()).toBe(true);
      await page.locator(".ref-back").click();
      await page.locator("[data-ref-grid]").waitFor({ state: "visible" });
      expect(await page.locator('a[data-ref-entry="variable"]').isVisible()).toBe(true);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );
});

// The Guide's hash target is held for 3000 ms while lazy demos load, so the mark is sampled past that.
const SETTLE_SAMPLE_MS = 3500;
const SAMPLE_GAP_MS = 100;
const ON_ATTACH = '#sidebar a[href$="#on-attach"]';
const DETACH = '#sidebar a[href$="#detach"]';
// The window height where the sidebar marked the section before the clicked one.
const SIDEBAR_VIEW_HEIGHT = 700;

interface MarkState {
  onAttach: boolean;
  detach: boolean;
}

async function openGuideAtHeight(height: number, path = "/guide"): Promise<Page> {
  const page = await openSitePage(browser!);
  await page.setViewportSize({ width: 1280, height });
  await page.goto(`${site!.base}${path}`);
  return page;
}

async function waitForDemos(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelectorAll(".demo-block").length > 0, undefined, {
    timeout: 15_000,
  });
}

// The hash of the deepest marked sidebar link, or null when none is marked.
async function markedHash(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const marked = document.querySelectorAll<HTMLAnchorElement>('#sidebar a[aria-current="page"]');
    return marked.length > 0 ? marked[marked.length - 1]!.hash : null;
  });
}

async function markState(page: Page): Promise<MarkState> {
  return page.evaluate(
    ([onAttach, detach]) => ({
      onAttach: document.querySelector(onAttach)?.getAttribute("aria-current") === "page",
      detach: document.querySelector(detach)?.getAttribute("aria-current") === "page",
    }),
    [ON_ATTACH, DETACH] as const,
  );
}

async function sampleMarks(page: Page, ms: number): Promise<MarkState[]> {
  const samples: MarkState[] = [];
  const end = Date.now() + ms;
  while (Date.now() < end) {
    samples.push(await markState(page));
    await page.waitForTimeout(SAMPLE_GAP_MS);
  }
  return samples;
}

suite("Guide page after the lazy mount", () => {
  test(
    "keeps a clicked sidebar section marked after the lazy demos load",
    async () => {
      const page = await openGuideAtHeight(SIDEBAR_VIEW_HEIGHT);
      await waitForDemos(page);
      await page.locator(ON_ATTACH).click();
      await page.waitForFunction(() => location.hash === "#on-attach");
      expect(await markState(page)).toEqual({ onAttach: true, detach: false });
      const samples = await sampleMarks(page, SETTLE_SAMPLE_MS);
      expect(samples.filter((sample) => sample.detach)).toEqual([]);
      expect(samples.at(-1)).toEqual({ onAttach: true, detach: false });
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "moves the mark to a later section after a wheel scroll past it",
    async () => {
      const page = await openGuideAtHeight(SIDEBAR_VIEW_HEIGHT);
      await waitForDemos(page);
      await page.locator(ON_ATTACH).click();
      await page.waitForFunction(() => location.hash === "#on-attach");
      await page.mouse.move(640, 400);
      // The section is tall once its demos load, so the gesture scrolls well past it.
      for (let step = 0; step < 6; step++) await page.mouse.wheel(0, 600);
      await page.waitForFunction(
        () => {
          const marked = document.querySelectorAll<HTMLAnchorElement>(
            '#sidebar a[aria-current="page"]',
          );
          const hash = marked[marked.length - 1]?.hash;
          return hash !== undefined && hash !== "" && hash !== "#on-attach";
        },
        undefined,
        { timeout: 5_000 },
      );
      const later = await page.evaluate(() => {
        const marked = document.querySelectorAll<HTMLAnchorElement>(
          '#sidebar a[aria-current="page"]',
        );
        const target = document.getElementById(marked[marked.length - 1]!.hash.slice(1));
        const section = target?.closest(".doc-section") ?? target;
        const clicked = document.getElementById("on-attach")!;
        return (
          section !== clicked &&
          (clicked.compareDocumentPosition(section!) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
        );
      });
      expect(later).toBe(true);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "opens a section from its address and keeps it marked",
    async () => {
      const page = await openGuideAtHeight(SIDEBAR_VIEW_HEIGHT, "/guide#on-attach");
      await waitForDemos(page);
      await page.waitForFunction(() => location.hash === "#on-attach");
      await page.waitForFunction(
        (selector) => document.querySelector(selector)?.getAttribute("aria-current") === "page",
        ON_ATTACH,
        { timeout: 5_000 },
      );
      const samples = await sampleMarks(page, SETTLE_SAMPLE_MS);
      expect(samples.filter((sample) => sample.detach)).toEqual([]);
      expect(samples.at(-1)).toEqual({ onAttach: true, detach: false });
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "marks the last Guide link, even when it cannot reach the landing line",
    async () => {
      const page = await openGuideAtHeight(SIDEBAR_VIEW_HEIGHT);
      await waitForDemos(page);
      const id = await page.evaluate(() => {
        const links = [...document.querySelectorAll<HTMLAnchorElement>("#sidebar a")].filter(
          (link) =>
            link.pathname === "/guide" &&
            link.hash.length > 1 &&
            document.getElementById(link.hash.slice(1)) !== null,
        );
        return links.at(-1)!.hash.slice(1);
      });
      await page.locator(`#sidebar a[href$="#${id}"]`).click();
      await page.waitForFunction((hash) => location.hash === hash, `#${id}`);
      const samples: (string | null)[] = [];
      const end = Date.now() + SETTLE_SAMPLE_MS;
      while (Date.now() < end) {
        samples.push(await markedHash(page));
        await page.waitForTimeout(SAMPLE_GAP_MS);
      }
      expect(samples.at(-1)).toBe(`#${id}`);
      expect(samples.every((hash) => hash === `#${id}`)).toBe(true);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "marks a demo's sub-link and moves the indicator after scrolling",
    async () => {
      const page = await open("/guide");
      await page.waitForFunction(
        () => document.querySelectorAll(".demo-block").length > 0,
        undefined,
        {
          timeout: 15_000,
        },
      );
      // The first demo of a section that fits the screen. The spy marks a demo only when all of it is in view.
      const target = await page.evaluate(() => {
        for (const block of document.querySelectorAll<HTMLElement>(".demo-block")) {
          const section = block.closest<HTMLElement>(".doc-section");
          if (!section || section.querySelector(".demo-block") !== block) continue;
          if (!document.querySelector(`#sidebar a[href$="#${block.id}"]`)) continue;
          if (block.offsetHeight > window.innerHeight) continue;
          return { demoId: block.id };
        }
        return null;
      });
      if (!target) throw new Error("the Guide needs a section whose first demo fits the screen");
      await page.waitForFunction(
        (id) => {
          // Demos that load above can move the page, so jump again until the link is marked.
          const top = document.getElementById(id)!.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top, behavior: "instant" });
          return (
            document
              .querySelector(`#sidebar a[href="/guide#${id}"]`)
              ?.getAttribute("aria-current") === "page" &&
            document.querySelector(".nav-indicator")?.classList.contains("is-ready") === true
          );
        },
        target.demoId,
        { timeout: 5_000 },
      );
      const state = await page.evaluate(
        (id) => ({
          current:
            document
              .querySelector(`#sidebar a[href="/guide#${id}"]`)
              ?.getAttribute("aria-current") ?? null,
          ready: document.querySelector(".nav-indicator")?.classList.contains("is-ready") ?? false,
        }),
        target.demoId,
      );
      expect(state).toEqual({ current: "page", ready: true });
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );
});
