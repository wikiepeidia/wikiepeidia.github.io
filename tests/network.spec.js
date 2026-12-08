// Slow phone networks: every page still shows its content, its scripts still run, and nothing throws.
// Chromium's own network throttling (DevTools protocol) slows everything this site serves itself,
// the 40 MB rickroll video included. Outside services stay offline (tests never use the internet).
const { test, expect } = require("@playwright/test");
const { COUNTER, letIn } = require("./helpers");

// latency in ms, throughput in bytes per second (the speeds WebPageTest and Chrome's "slow-2g" use)
const kbps = (n) => (n * 1000) / 8;
const NETWORKS = {
  "very slow 2G": { latency: 2000, downloadThroughput: kbps(50), uploadThroughput: kbps(50) },
  "2G": { latency: 800, downloadThroughput: kbps(280), uploadThroughput: kbps(256) },
  "3G": { latency: 300, downloadThroughput: kbps(1600), uploadThroughput: kbps(768) },
  "4G": { latency: 170, downloadThroughput: kbps(9000), uploadThroughput: kbps(9000) },
};

const throttle = async (page, net) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, ...net });
};
const offlineOutside = (page) => page.route((url) => new URL(url.href).hostname !== "localhost", (r) => r.abort("internetdisconnected"));
const watchErrors = (page) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
};

for (const [name, net] of Object.entries(NETWORKS)) {
  test.describe(`on ${name}`, () => {
    test.skip(({ browserName }) => browserName !== "chromium", "throttling uses Chromium's DevTools protocol");
    test.setTimeout(180_000);

    test("homepage: the rickroll, the ads, the counter and the way to the profile all arrive", async ({ page }) => {
      const errors = watchErrors(page);
      await offlineOutside(page);
      // the counter answers (after the same slow trip as everything else); its live stream stays off
      await page.route(COUNTER, (r) => (r.request().url().includes("/stream/") ? r.abort() : r.fulfill({ json: { value: 1337 } })));
      await throttle(page, net);
      await page.goto("/", { waitUntil: "commit", timeout: 120_000 });
      await expect(page.locator("h1")).toContainText("WATCH ON YOUTUBE", { timeout: 120_000 });
      await expect(page.locator('a[href="html/captcha.html"]')).toBeAttached();
      await expect(page.locator("#ads")).toHaveAttribute("data-ready", "", { timeout: 120_000 });
      await expect(page.locator("#visits")).toBeVisible({ timeout: 60_000 });
      expect(errors).toEqual([]);
    });

    test("rickCAPTCHA: the first game and the way out show up", async ({ page }) => {
      const errors = watchErrors(page);
      await offlineOutside(page);
      await throttle(page, net);
      await page.goto("/html/captcha.html", { waitUntil: "commit", timeout: 120_000 });
      await expect(page.locator(".escape")).toBeVisible({ timeout: 120_000 });
      await expect(page.locator("main h2").first()).toBeVisible(); // "Are you a robot?"
      expect(errors).toEqual([]);
    });

    test("profile: every list renders, avatar or not", async ({ page }) => {
      const errors = watchErrors(page);
      await letIn(page);
      await offlineOutside(page);
      await throttle(page, net);
      await page.goto("/html/profile.html", { waitUntil: "commit", timeout: 120_000 });
      await expect(page.locator("#project-list .project").first()).toBeAttached({ timeout: 120_000 });
      await expect(page.locator("#stack-list li").first()).toBeAttached();
      await expect(page.locator("#game-list li").first()).toBeAttached();
      expect(errors).toEqual([]);
    });
  });
}
