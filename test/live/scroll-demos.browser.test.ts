import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chromium, type Browser, type Locator, type Page } from "playwright";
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

beforeAll(async () => {
  if (browser) site = await serveSite();
}, BUILD_TIMEOUT_MS);

afterAll(async () => {
  await browser?.close();
  site?.close();
});

// A demo mounts when its code panel comes on screen. "Run again" mounts it directly.
async function openGuideDemo(page: Page, id: string): Promise<Locator> {
  await page.goto(`${site!.base}/guide`);
  const block = page.locator(`#${id}`);
  await block.getByRole("button", { name: "Run again" }).click();
  await block.locator(".card").first().waitFor({ state: "attached", timeout: 10_000 });
  return block;
}

// Scrolls the page until the card's progress is `target`, where 0 is its top at the screen's
// bottom and 1 is its bottom at the screen's top (the default SCROLL range).
async function scrollCardTo(page: Page, card: Locator, target: number): Promise<void> {
  const delta = await card.evaluate(
    (el, progress) => {
      const rect = el.getBoundingClientRect();
      const wanted = window.innerHeight - progress * (window.innerHeight + rect.height);
      return rect.top - wanted;
    },
    target,
  );
  await page.evaluate((amount) => window.scrollBy(0, amount), delta);
  await page.waitForTimeout(120);
}

async function opacityOf(card: Locator): Promise<number> {
  return card.evaluate((el) => Number(getComputedStyle(el).opacity));
}

// A card with no `on` plays by time, so it needs a moment to end.
async function waitUntilShown(card: Locator): Promise<void> {
  const deadline = Date.now() + 5_000;
  while ((await opacityOf(card)) <= 0.95 && Date.now() < deadline) await Bun.sleep(50);
}

suite("SCROLL demos on the Guide", () => {
  test(
    "a card plays back as the page scrolls up",
    async () => {
      const page = await openSitePage(browser!);
      await page.setViewportSize({ width: 1280, height: 800 });
      const block = await openGuideDemo(page, "scroll-reverse");
      const card = block.locator(".card");

      await scrollCardTo(page, card, 0);
      const atStart = await opacityOf(card);
      await scrollCardTo(page, card, 1);
      const atEnd = await opacityOf(card);
      expect(atStart).toBeLessThan(0.05);
      expect(atEnd).toBeGreaterThan(0.95);

      await scrollCardTo(page, card, 0.5);
      const downward = await opacityOf(card);
      await scrollCardTo(page, card, 1);
      await scrollCardTo(page, card, 0.5);
      const upward = await opacityOf(card);
      expect(Math.abs(downward - upward)).toBeLessThan(0.02);

      await scrollCardTo(page, card, 0);
      expect(await opacityOf(card)).toBeLessThan(0.05);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "the wrong card with no on plays once and ignores the scroll",
    async () => {
      const page = await openSitePage(browser!);
      await page.setViewportSize({ width: 1280, height: 800 });
      const block = await openGuideDemo(page, "scroll-mistakes");
      const wrong = block.locator(".card.wrong").first();
      const right = block.locator(".card.right").first();

      await scrollCardTo(page, right, 0);
      await waitUntilShown(wrong);
      expect(await opacityOf(right)).toBeLessThan(0.05);
      expect(await opacityOf(wrong)).toBeGreaterThan(0.95);

      await scrollCardTo(page, right, 1);
      expect(await opacityOf(right)).toBeGreaterThan(0.95);
      expect(await opacityOf(wrong)).toBeGreaterThan(0.95);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "the swapped start and end card plays backward beside the right card",
    async () => {
      const page = await openSitePage(browser!);
      await page.setViewportSize({ width: 1280, height: 800 });
      const block = await openGuideDemo(page, "scroll-mistakes");
      const swapped = block.locator(".card.wrong").nth(1);
      const right = block.locator(".card.right").nth(1);

      await scrollCardTo(page, right, 0.25);
      const rightEarly = await opacityOf(right);
      const swappedEarly = await opacityOf(swapped);
      await scrollCardTo(page, right, 0.75);
      const rightLate = await opacityOf(right);
      const swappedLate = await opacityOf(swapped);

      expect(rightLate).toBeGreaterThan(rightEarly);
      expect(swappedLate).toBeLessThan(swappedEarly);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );
});
