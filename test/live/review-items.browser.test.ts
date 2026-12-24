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

const WIDTHS = [1280, 380] as const;
const THEMES = ["light", "dark"] as const;

async function openAt(width: number, theme: string, path: string): Promise<Page> {
  const page = await openSitePage(browser!);
  await page.setViewportSize({ width, height: width > 500 ? 800 : 740 });
  await page.addInitScript((value) => {
    try {
      localStorage.setItem("lusia-web-theme", value);
    } catch {
      // Storage can be blocked. The theme still applies below.
    }
    document.documentElement.dataset.theme = value;
  }, theme);
  await page.goto(`${site!.base}${path}`);
  return page;
}

suite("docs issue checklist", () => {
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      test(
        `playground file bar buttons do not overlap and the new-file form opens at the left (${width}, ${theme})`,
        async () => {
          const page = await openAt(width, theme, "/playground");
          await page.waitForSelector(".code-tab-add", { timeout: 20_000 });
          const result = await page.evaluate(() => {
            const icons = [...document.querySelectorAll<HTMLElement>(".play-actions > .play-icon")];
            const boxes = icons.map((el) => el.getBoundingClientRect());
            let overlaps = 0;
            for (let i = 0; i < boxes.length; i++) {
              for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i]!;
                const b = boxes[j]!;
                if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
                  overlaps++;
                }
              }
            }
            const add = document.querySelector(".code-tab-add")!.getBoundingClientRect();
            document.querySelector<HTMLButtonElement>(".code-tab-add")!.click();
            return { overlaps, iconWidths: boxes.map((box) => Math.round(box.width)), addLeft: add.left, addTop: add.top };
          });
          await page.waitForSelector(".play-form", { timeout: 5_000 });
          await page.waitForTimeout(800);
          const form = await page.locator(".play-form").first().boundingBox();
          expect(result.overlaps).toBe(0);
          expect(result.iconWidths.every((w) => w === result.iconWidths[0])).toBe(true);
          expect(form!.x).toBeLessThanOrEqual(result.addLeft + 1);
          expect(form!.y).toBeGreaterThan(result.addTop);
          await page.close();
        },
        TEST_TIMEOUT_MS,
      );

      test(
        `the install row stays put after a swap (${width}, ${theme})`,
        async () => {
          const page = await openAt(width, theme, "/");
          await page.waitForSelector(".install-command", { timeout: 20_000 });
          // The page settles over the first second.
          await page.waitForTimeout(1500);
          // The text's place inside the pill, so anything above the row does not count.
          const top = () =>
            page.evaluate(() => {
              const text = document.querySelector(".install-text")!.getBoundingClientRect();
              const pill = document.querySelector(".install-pill")!.getBoundingClientRect();
              return text.top - pill.top;
            });
          const before = await top();
          await page.locator(".install-choice").nth(1).click();
          await page.mouse.move(3, 3);
          await page.waitForTimeout(900);
          expect(await top()).toBeCloseTo(before, 0);
          await page.close();
        },
        TEST_TIMEOUT_MS,
      );

      test(
        `the Guide marks the current page in the sidebar (${width}, ${theme})`,
        async () => {
          const page = await openAt(width, theme, "/guide");
          await page.waitForSelector(".doc-section", { timeout: 20_000 });
          await page.waitForTimeout(600);
          const styles = await page.evaluate(() => {
            const links = [...document.querySelectorAll<HTMLAnchorElement>("nav a, aside a, .sidebar a")].filter(
              (a) => a.offsetParent !== null,
            );
            const current = links.find((a) => a.getAttribute("aria-current") === "page") ?? links.find((a) => a.textContent?.includes("What is Lusia"));
            const other = links.find((a) => a !== current && a.textContent?.includes("Home"));
            return {
              current: current ? getComputedStyle(current).color : null,
              other: other ? getComputedStyle(other).color : null,
            };
          });
          expect(styles.current).not.toBeNull();
          expect(styles.current).not.toBe(styles.other);
          await page.close();
        },
        TEST_TIMEOUT_MS,
      );

      test(
        `a Guide page shows its "You will learn" line and the Lifecycle demo (${width}, ${theme})`,
        async () => {
          const page = await openAt(width, theme, "/guide");
          const section = page.locator("#lifecycle");
          const learn = await section.locator(".doc-learn").first().textContent();
          expect(learn).toContain("You will learn:");
          await section.locator(".demo-block").first().waitFor({ state: "attached", timeout: 10_000 });
          await page.close();
        },
        TEST_TIMEOUT_MS,
      );
    }
  }
});
