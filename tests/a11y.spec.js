// WCAG 2.2 AA check (axe-core) on every page and every captcha step, in light and dark theme, on desktop and phone.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { PHONE, TINY, letIn } = require("./helpers");

const local = (url) => new URL(url).hostname === "localhost";

// What each page needs before it is checked. Captcha steps are opened directly with the page's own go().
const PAGES = {
  "homepage": { url: "/" },
  "profile": { url: "/html/profile.html" },
  ...Object.fromEntries(["robot", "grid", "lyric", "whack", "scratch", "done"].map((s) => [
    `captcha: ${s}`, { url: "/html/captcha.html", step: s },
  ])),
};

// Scroll top to bottom so every scroll-revealed block is actually shown before checking it.
const revealAll = async (page) => {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 400) await page.evaluate((y) => scrollTo(0, y), y);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(100);
};

const check = async (page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude("iframe") // YouTube's own player is not ours to fix
    .analyze();
  // readable failure: rule, impact, and the first offending elements
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
};

for (const [device, use] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["phone", PHONE]]) {
  for (const colorScheme of ["light", "dark"]) {
    test.describe(`${device}, ${colorScheme} theme`, () => {
      test.use({ ...use, colorScheme, reducedMotion: "reduce" });

      test.beforeEach(async ({ page }) => {
        await page.route((url) => !local(url.href), (r) => r.abort()); // offline: checks our pages, not third parties
        await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY }));
        await letIn(page); // the profile needs a captcha pass
        await page.route(/abacus\.jasoncameron\.dev/, (r) => r.fulfill({ json: { value: 1337 } })); // show the visitor counter
      });

      for (const [name, { url, step }] of Object.entries(PAGES)) {
        test(`${name}: no WCAG 2.2 AA violations`, async ({ page }) => {
          await page.goto(url);
          if (step) await page.evaluate((s) => go(s), step);
          if (url === "/") { // check the ads and the visitor counter too
            await expect(page.locator("#ads .ad").first()).toBeVisible();
            await expect(page.locator("#visits")).toBeVisible();
          }
          await revealAll(page);
          expect(await check(page)).toEqual([]);
        });
      }

      test("the page really follows the theme", async ({ page }) => {
        const bg = async (url) => { await page.goto(url); return page.evaluate(() => getComputedStyle(document.body).backgroundColor); };
        const lum = (rgb) => rgb.match(/\d+/g).slice(0, 3).reduce((a, b) => a + Number(b), 0) / 3;
        for (const url of ["/", "/html/captcha.html", "/html/profile.html"]) {
          const l = lum(await bg(url));
          if (colorScheme === "dark") expect(l, url).toBeLessThan(60);
          else expect(l, url).toBeGreaterThan(200);
        }
      });
    });
  }
}
