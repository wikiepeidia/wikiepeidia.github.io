// WCAG 2.2 AA check (axe-core) on every page and every captcha step, in light and dark theme, on desktop and phone.
const { test, expect } = require("@playwright/test");
const { PHONE, setupHome, letIn, revealAll, checkA11y } = require("../helpers");

const CAPTCHA_STAGES = ["robot", "grid", "lyric", "whack", "scratch", "done"];

for (const [device, use] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["phone", PHONE]]) {
  for (const colorScheme of ["light", "dark"]) {
    test.describe(`${device}, ${colorScheme} theme`, () => {
      test.use({ ...use, colorScheme, reducedMotion: "reduce" });

      test.beforeEach(async ({ page }) => {
        await setupHome(page, { counter: 1337 });
        await letIn(page); // the profile needs a captcha pass
      });

      test("homepage: no WCAG 2.2 AA violations", async ({ page }) => {
        await page.goto("/");
        await expect(page.locator("#ads .ad").first()).toBeVisible();
        await expect(page.locator("#visits")).toBeVisible();
        await revealAll(page);
        expect(await checkA11y(page)).toEqual([]);
      });

      test("profile (including language switcher and pet/rank cards): no WCAG 2.2 AA violations", async ({ page }) => {
        await page.goto("/html/profile.html");
        await expect(page.locator("#lang-select")).toBeVisible();
        await revealAll(page);
        expect(await checkA11y(page)).toEqual([]);
      });

      test("rickCAPTCHA (all 6 stages): no WCAG 2.2 AA violations", async ({ page }) => {
        await page.goto("/html/captcha.html");
        for (const step of CAPTCHA_STAGES) {
          await page.evaluate((s) => go(s), step);
          await expect(page.locator(`[data-stage="${step}"]`)).toBeVisible();
          expect(await checkA11y(page), `captcha:${step}`).toEqual([]);
        }
      });

      test("every page follows the system colour scheme", async ({ page }) => {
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
