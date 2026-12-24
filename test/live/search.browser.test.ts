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

beforeAll(async () => {
  if (browser) site = await serveSite();
}, BUILD_TIMEOUT_MS);

afterAll(async () => {
  await browser?.close();
  site?.close();
});

// Opens the Guide with the palette focused, at a viewport size.
async function openPalette(width: number, height: number): Promise<Page> {
  const page = await openSitePage(browser!);
  await page.setViewportSize({ width, height });
  await page.goto(`${site!.base}/guide`);
  await page.waitForSelector("#search");
  await page.locator("#search").focus();
  await page.waitForFunction(
    () => document.querySelector(".search")?.classList.contains("is-open") === true,
    undefined,
    { timeout: 5_000 },
  );
  await page.waitForTimeout(800);
  return page;
}

async function boxTopAndBannerBottom(page: Page): Promise<{ top: number; banner: number }> {
  return page.evaluate(() => ({
    top: document.querySelector(".search")!.getBoundingClientRect().top,
    banner: document.querySelector(".status-strip")!.getBoundingClientRect().bottom,
  }));
}

suite("Search palette", () => {
  test(
    "the open box starts below the pre-release banner on a desktop",
    async () => {
      const page = await openPalette(1280, 720);
      const { top, banner } = await boxTopAndBannerBottom(page);
      expect(top).toBeGreaterThanOrEqual(banner - 1);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "the open box starts below the pre-release banner on a phone",
    async () => {
      const page = await openPalette(380, 740);
      const { top, banner } = await boxTopAndBannerBottom(page);
      // The Shell tracks the banner in whole pixels, so allow one pixel of rounding.
      expect(top).toBeGreaterThanOrEqual(banner - 1);
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "the input keeps its size and the box is not scaled during the glide",
    async () => {
      const page = await openSitePage(browser!);
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`${site!.base}/guide`);
      await page.waitForSelector("#search");
      await page.waitForTimeout(800);
      await page.locator("#search").focus();
      const samples: Array<{ font: string; transform: string }> = [];
      for (let index = 0; index < 6; index++) {
        samples.push(
          await page.evaluate(() => ({
            font: getComputedStyle(document.querySelector("#search")!).fontSize,
            transform: getComputedStyle(document.querySelector(".search")!).transform,
          })),
        );
        await page.waitForTimeout(60);
      }
      expect(new Set(samples.map((sample) => sample.font))).toEqual(new Set(["16px"]));
      expect(new Set(samples.map((sample) => sample.transform))).toEqual(new Set(["none"]));
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "a word with one typo finds real entries, not the suggestions",
    async () => {
      const page = await openPalette(1280, 720);
      await page.fill("#search", "varaible");
      // With no match the palette shows its suggestions instead, so the typo must find real entries.
      await page.waitForFunction(
        () =>
          document.querySelectorAll(".search-title").length > 0 &&
          ![...document.querySelectorAll(".search-group-title")].some((title) =>
            /suggest/i.test(title.textContent ?? ""),
          ),
        undefined,
        { timeout: 5_000 },
      );
      await page.close();
    },
    TEST_TIMEOUT_MS,
  );
});
