// Slow & flaky phone networks: every page still shows its content, its scripts still run, and nothing throws.
// Chromium's own network throttling (DevTools protocol) slows every local asset; rickroll.mp4 uses the 3 s test clip
// so throttled tests verify real 2G/3G/4G resilience in seconds instead of streaming 40 MB at 50 kbps.
const { test, expect } = require("@playwright/test");
const { COUNTER, TINY, isLocal, offlineOutside, watchErrors, letIn } = require("../helpers");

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
const quietCounter = (page) =>
  page.route(COUNTER, (r) => (r.request().url().includes("/stream/") ? r.abort() : r.fulfill({ json: { value: 1337 } })));
const lightVideo = (page) =>
  page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));

for (const [name, net] of Object.entries(NETWORKS)) {
  test.describe(`on ${name}`, () => {
    test.skip(({ browserName }) => browserName !== "chromium", "throttling uses Chromium's DevTools protocol");
    test.setTimeout(90_000);

    test("homepage: the rickroll, the ads, the counter and the way to the profile all arrive", async ({ page }) => {
      const errors = watchErrors(page);
      await offlineOutside(page, "internetdisconnected");
      await lightVideo(page);
      await quietCounter(page);
      await throttle(page, net);
      await page.goto("/", { waitUntil: "commit", timeout: 60_000 });
      await expect(page.locator("h1")).toContainText("WATCH ON YOUTUBE", { timeout: 60_000 });
      await expect(page.locator('a[href="html/captcha.html"]')).toBeAttached();
      await expect(page.locator("#ads")).toHaveAttribute("data-ready", "", { timeout: 60_000 });
      await expect(page.locator("#visits")).toBeVisible({ timeout: 30_000 });
      expect(errors).toEqual([]);
    });

    test("rickCAPTCHA: the first game and the way out show up", async ({ page }) => {
      const errors = watchErrors(page);
      await offlineOutside(page, "internetdisconnected");
      await throttle(page, net);
      await page.goto("/html/captcha.html", { waitUntil: "commit", timeout: 60_000 });
      await expect(page.locator(".escape")).toBeVisible({ timeout: 60_000 });
      await expect(page.locator("main h2").first()).toBeVisible({ timeout: 60_000 }); // "Are you a robot?"
      expect(errors).toEqual([]);
    });

    test("profile: every list renders, avatar or not", async ({ page }) => {
      const errors = watchErrors(page);
      await letIn(page);
      await offlineOutside(page, "internetdisconnected");
      await throttle(page, net);
      await page.goto("/html/profile.html", { waitUntil: "commit", timeout: 60_000 });
      await expect(page.locator("#project-list .project").first()).toBeAttached({ timeout: 60_000 });
      await expect(page.locator("#stack-list li").first()).toBeAttached();
      await expect(page.locator("#game-list li").first()).toBeAttached();
      expect(errors).toEqual([]);
    });
  });
}

// ── Flaky networks: a real phone on 4G+ with 57% packet loss ──
// Deterministic FNV-1a hash maps each URL to repeatable latency + TCP resend backoff so failures can always be replayed.
const PING = [655, 2217, 2446, 577, 1276, 1350, 57, 174, 72, 1261, 1081, 71, 59, 366, 146, 68, 178, 137, 1064, 161,
  95, 1306, 2097, 1315, 1337, 190, 341, 327, 2569, 1173, 367, 248, 314, 1150, 137, 310, 2235, 2111, 2090, 239]; // ms
const LOSS = 0.57;
const luck = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32; };
const lateness = (url) => {
  let ms = PING[Math.floor(luck(url) * PING.length)];
  for (let i = 0; i < 3 && luck(url + i) < LOSS; i++) ms += 1000 * 2 ** i; // 1 s, 2 s, 4 s TCP resend waits
  return ms;
};
const flaky = (page) => page.route(isLocal, async (r) => {
  await new Promise((done) => setTimeout(done, lateness(r.request().url())));
  await r.continue().catch(() => {}); // the test may be over by then
});

test.describe("on a flaky phone network (57% packet loss)", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "one browser is enough for network timing");
  test.setTimeout(90_000);

  test("the lateness model matches the phone: most files a bit late, some seconds late", () => {
    const waits = Array.from({ length: 500 }, (_, i) => lateness(`http://127.0.0.1:4173/file${i}.js`));
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(57);
    expect(Math.max(...waits)).toBeLessThanOrEqual(Math.max(...PING) + 7000);
    expect(waits.filter((ms) => ms > 1000).length).toBeGreaterThan(150);
  });

  test("homepage: every file late, some very late, and it all still arrives", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page, "internetdisconnected");
    await lightVideo(page);
    await quietCounter(page);
    await flaky(page);
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator("h1")).toContainText("WATCH ON YOUTUBE", { timeout: 60_000 });
    await expect(page.locator("#ads")).toHaveAttribute("data-ready", "", { timeout: 60_000 });
    await expect(page.locator("#visits")).toBeVisible({ timeout: 60_000 });
    expect(errors).toEqual([]);
  });

  test("rickCAPTCHA → profile: the way in still works when every step is late", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page, "internetdisconnected");
    await flaky(page);
    await page.goto("/html/captcha.html", { waitUntil: "commit" });
    await expect(page.locator("main h2").first()).toBeVisible({ timeout: 60_000 });
    await page.locator(".escape").click();
    await expect(page).toHaveURL(/profile\.html$/, { timeout: 60_000 });
    await expect(page.locator("#project-list .project").first()).toBeAttached({ timeout: 60_000 });
    expect(errors).toEqual([]);
  });

  // One file never makes it (every resend lost). Whatever it was, the page still does its main job.
  const LOST = {
    "/": [
      "css/home.css", "css/ads.css", "js/i18n-core.js", "js/i18n.js", "js/i18n/home.js",
      "js/home-player.js", "js/home-trail-core.js", "js/home-trail.js",
      "js/ads-core.js", "js/ads.js", "js/visits-core.js", "js/visits.js", "assets/ads.json",
    ],
    "/html/captcha.html": ["css/captcha.css", "js/i18n-core.js", "js/i18n.js", "js/i18n/captcha.js", "js/captcha-core.js"],
    "/html/profile.html": [
      "css/style.css", "js/profile-boot.js", "js/i18n-core.js", "js/i18n.js", "js/i18n/profile.js",
      "js/data.js", "js/profile-render.js", "js/main.js", "assets/avatar.png",
    ],
  };
  for (const [pagePath, files] of Object.entries(LOST)) {
    for (const file of files) {
      test(`${pagePath}: still does its job when ${file} never arrives`, async ({ page }) => {
        const errors = watchErrors(page);
        await offlineOutside(page, "internetdisconnected");
        await lightVideo(page);
        await quietCounter(page);
        await page.route((u) => isLocal(u) && u.pathname.endsWith(file), (r) => r.abort("connectionreset"));
        if (pagePath === "/html/profile.html") await letIn(page);
        await page.goto(pagePath);
        if (pagePath === "/") {
          await expect(page.locator("h1")).toContainText("WATCH ON YOUTUBE");
          await expect(page.locator('a[href="html/captcha.html"]')).toBeVisible();
        } else if (pagePath.includes("captcha")) {
          await expect(page.locator("main h2").first()).toBeVisible();
          await page.locator(".escape").click();
          await expect(page).toHaveURL(/profile\.html$/);
          await page.waitForTimeout(300); // a redirect back would happen right away
          await expect(page).toHaveURL(/profile\.html$/);
        } else {
          await expect(page.locator("h1")).toContainText("wikiepeidia");
          if (!/data|main|profile-render/.test(file)) await expect(page.locator("#project-list .project").first()).toBeAttached();
        }
        expect(errors).toEqual([]);
      });
    }
  }

  test("/html/captcha.html: escape link still admits unverified visitors when js/captcha.js fails to load (one-visit only)", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page, "internetdisconnected");
    const blockCaptcha = (u) => isLocal(u) && u.pathname.endsWith("js/captcha.js");
    await page.route(blockCaptcha, (r) => r.abort("connectionreset"));

    await page.goto("/html/captcha.html");
    await expect(page.locator(".escape")).toBeVisible();
    await page.locator(".escape").click();
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await expect(page.locator("#project-list .project").first()).toBeAttached();
    expect(errors).toEqual([]);

    // Reloading profile.html after consuming the one-visit escape redirects back to captcha.html
    await page.unroute(blockCaptcha);
    await page.goto("/html/profile.html");
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    // Direct query-string access without captcha referrer is rejected
    await page.goto("/html/profile.html?let-in=once");
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
  });

  test("/html/profile.html: direct unauthorized visitor is still redirected to captcha when js/profile-boot.js fails to load", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page, "internetdisconnected");
    const blockBoot = (u) => isLocal(u) && u.pathname.endsWith("js/profile-boot.js");
    await page.route(blockBoot, (r) => r.abort("connectionreset"));

    await page.goto("/html/profile.html");
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    expect(errors).toEqual([]);
  });

  test("/html/profile.html: one-visit let-in-once ticket is still consumed when js/profile-boot.js fails to load", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page, "internetdisconnected");
    const blockBoot = (u) => isLocal(u) && u.pathname.endsWith("js/profile-boot.js");
    await page.route(blockBoot, (r) => r.abort("connectionreset"));

    await page.goto("/html/captcha.html");
    await page.locator(".escape").click();
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await expect(page.locator("#project-list .project").first()).toBeAttached();
    // Ticket must have been consumed by main.js fallback (not left sitting in sessionStorage)
    expect(await page.evaluate(() => sessionStorage.getItem("let-in-once"))).toBeNull();
    expect(errors).toEqual([]);

    // Next direct open in the same tab (even after profile-boot.js recovers) must go back to captcha.html
    await page.unroute(blockBoot);
    await page.goto("/html/profile.html");
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
  });

  test("the ~70 s blackout: the live counter picks up again when the connection comes back", async ({ page, context }) => {
    await offlineOutside(page, "internetdisconnected");
    await lightVideo(page);
    let streams = 0;
    await page.route(COUNTER, (r) => {
      if (!r.request().url().includes("/stream/")) return r.fulfill({ json: { value: 1337 } });
      streams++;
      return r.fulfill({ contentType: "text/event-stream", body: `retry: 300\ndata: {"value":${streams === 1 ? 1338 : 1400}}\n\n` });
    });
    await page.goto("/");
    const said = page.locator("#visits .sr");
    await expect(said).toContainText("1,338");
    await context.setOffline(true);
    await page.waitForTimeout(1500); // a few reconnects fail while it's dark
    await context.setOffline(false);
    await expect(said).toContainText("1,400", { timeout: 15_000 });
  });
});
