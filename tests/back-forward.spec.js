// Real browser Back/Forward between the pages. Playwright normally switches the back/forward cache off, so this file
// switches it back on; the browser may still reload instead (it does while requests are intercepted). Both paths must
// end with the rickroll playing. The cached-restore path is also simulated directly in index.spec.js.
const { test, expect } = require("@playwright/test");
const { AD_APIS, COUNTER, WIX_VIDEO, TINY, fakeYouTube, rick, isPlaying } = require("./helpers");

test.use({ launchOptions: { ignoreDefaultArgs: ["--disable-back-forward-cache"] } });

test.beforeEach(async ({ page }) => {
  await page.route(WIX_VIDEO, (r) => r.abort());
  await page.route(AD_APIS, (r) => r.abort());
  await page.route(COUNTER, (r) => r.abort());
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
  await fakeYouTube(page);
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
