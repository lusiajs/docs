import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";
import {
  BUILD_TIMEOUT_MS,
  TEST_TIMEOUT_MS,
  openSitePage,
  serveSite,
  type SiteServer,
} from "./serve.ts";

const launch = await chromium
  .launch({ executablePath: process.env.LUSIA_CHROMIUM || undefined })
  .then((browser) => ({ browser, reason: "" }))
  .catch((error: Error) => ({ browser: null, reason: error.message.split("\n")[0] }));
const browser: Browser | null = launch.browser;
const suite = browser ? describe : describe.skip;

let site: SiteServer | undefined;

type Counts = { window: number; document: number };

declare global {
  interface Window {
    __activeListeners: () => Counts;
    __startPageOut: () => void;
    __pageOut: { start: number; removed: number | null };
    __pageOutObserver: MutationObserver;
  }
}

beforeAll(async () => {
  if (browser) site = await serveSite();
}, BUILD_TIMEOUT_MS);

afterAll(async () => {
  await browser?.close();
  site?.close();
});

// Runs before the app. It records each listener added to window or document that is still
// active: removeEventListener drops it, and an AbortSignal abort drops it too.
const TRACK_LISTENERS = `
  (() => {
    const active = new Map();
    const ids = new WeakMap();
    let next = 1;
    const addEvent = EventTarget.prototype.addEventListener;
    const removeEvent = EventTarget.prototype.removeEventListener;
    const idOf = (listener) => {
      if (!ids.has(listener)) ids.set(listener, next++);
      return ids.get(listener);
    };
    const nameOf = (target) => (target === window ? "window" : target === document ? "document" : "");
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      const name = nameOf(this);
      if (!name || !listener) return addEvent.call(this, type, listener, options);
      const capture = typeof options === "boolean" ? options : !!(options && options.capture);
      const key = name + "|" + type + "|" + idOf(listener) + "|" + capture;
      const signal = options && typeof options === "object" ? options.signal : undefined;
      if (signal && signal.aborted) return;
      if (!active.has(key)) active.set(key, { name, type });
      if (signal) signal.addEventListener("abort", () => active.delete(key), { once: true });
      return addEvent.call(this, type, listener, options);
    };
    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      const name = nameOf(this);
      if (name && listener) {
        const capture = typeof options === "boolean" ? options : !!(options && options.capture);
        active.delete(name + "|" + type + "|" + idOf(listener) + "|" + capture);
      }
      return removeEvent.call(this, type, listener, options);
    };
    window.__activeListeners = () => {
      const counts = { window: 0, document: 0 };
      for (const entry of active.values()) counts[entry.name] += 1;
      return counts;
    };
    window.__startPageOut = () => {
      const old = document.querySelector(".page-root");
      const record = { start: performance.now(), removed: null };
      const observer = new MutationObserver(() => {
        if (record.removed === null && old && !old.isConnected) record.removed = performance.now();
      });
      observer.observe(document.getElementById("outlet"), { childList: true, subtree: true });
      window.__pageOut = record;
      window.__pageOutObserver = observer;
    };
  })();
`;

async function openSite(page: Page, path: string): Promise<void> {
  await page.goto(`${site!.base}${path}`);
  await page.waitForSelector(".page-root");
}

async function clickLink(page: Page, path: string): Promise<void> {
  await page.evaluate(() => window.__startPageOut());
  await page.locator(`a[href="${path}"]:visible`).first().click();
  await page.waitForFunction(
    () => document.querySelectorAll(".page-root").length === 1,
    undefined,
    { timeout: 10_000 },
  );
}

async function listeners(page: Page): Promise<Counts> {
  return page.evaluate(() => window.__activeListeners());
}

async function pageOutMs(page: Page): Promise<number> {
  return page.evaluate(() => {
    const record = window.__pageOut;
    window.__pageOutObserver.disconnect();
    return record.removed === null ? -1 : record.removed - record.start;
  });
}

suite("listeners on the Guide", () => {
  test(
    "visits to the Guide leave no listeners on window or document behind",
    async () => {
      const page = await openSitePage(browser!);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.addInitScript(TRACK_LISTENERS);
      await openSite(page, "/");
      const before = await listeners(page);
      const guide: Counts[] = [];
      const home: Counts[] = [];
      const pageOut: number[] = [];

      for (let visit = 0; visit < 4; visit++) {
        await clickLink(page, "/guide");
        await page.waitForSelector(".doc-section");
        await page.waitForTimeout(400);
        guide.push(await listeners(page));

        await clickLink(page, "/");
        await page.waitForSelector(".page-root.home");
        await page.waitForTimeout(400);
        home.push(await listeners(page));
        pageOut.push(await pageOutMs(page));
      }

      // The first visit mounts the Guide's one-time listeners. Later visits add and drop the same set.
      const settled = guide.slice(1);
      for (const sample of settled) expect(sample).toEqual(settled[0]!);
      for (const sample of home) expect(sample).toEqual(before);
      for (const ms of pageOut) expect(ms).toBeGreaterThan(0);
      await page.close();
    },
    TEST_TIMEOUT_MS * 3,
  );
});
