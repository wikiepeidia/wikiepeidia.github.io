// Real browser Back/Forward between the pages. Playwright normally switches the back/forward cache off, so this file
// switches it back on; the browser may still reload instead (it does while requests are intercepted). Both paths must
// end with the rickroll playing. The cached-restore path is also simulated directly in index.spec.js.
const { test, expect } = require("@playwright/test");
const { setupHome, rick, isPlaying } = require("../helpers");

test.use({ launchOptions: { ignoreDefaultArgs: ["--disable-back-forward-cache"] } });

test.beforeEach(async ({ page }) => {
  await setupHome(page);
});

test("homepage → captcha → Back: lands on the rickroll at the top, and it is playing", async ({ page }) => {
  await page.goto("/");
  await expect.poll(() => isPlaying(rick(page))).toBe(true);
  await page.getByRole("link", { name: "View my real profile" }).click(); // clicked way down the page
  await expect(page).toHaveURL(/\/html\/captcha\.html$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect.poll(() => isPlaying(rick(page))).toBe(true);
});

test("Back, Forward, Back again: still playing every time, the captcha restarts cleanly", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View my real profile" }).click();
  for (let i = 0; i < 2; i++) {
    await page.goBack();
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    await page.goForward();
    await expect(page.locator('[data-stage="robot"]')).toBeVisible();
  }
});

test("Back after unmuting: the video plays again (with sound if allowed, muted if not, never stopped)", async ({ page }) => {
  await page.goto("/");
  await page.locator(".far .note").first().click(); // sound on
  await page.getByRole("link", { name: "View my real profile" }).click();
  await page.goBack();
  await expect.poll(() => isPlaying(rick(page))).toBe(true);
});

test("switching language on profile and pressing Back updates the homepage language cleanly", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "View my real profile" }).click();
  await page.getByRole("link", { name: /I'm boring/ }).click();
  await expect(page).toHaveURL(/\/html\/profile\.html$/);
  await page.locator("#lang-select").selectOption("vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator(".real a")).toHaveText("Xem hồ sơ thật của tôi");
});
