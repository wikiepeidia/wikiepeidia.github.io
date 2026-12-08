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

// ── Flaky networks: a real phone on 4G+ with 57% packet loss ──
// `ping 1.1.1.1` from that phone: answers took 43 ms to 2.8 s (average 422 ms), and once nothing came back for ~70 s.
// Chromium can't drop packets, so we play what the browser sees from it: TCP resends what was lost after a wait, so
// every file arrives late and some very late; a file can be lost for good; and the whole connection can vanish.
const PING = [655, 2217, 2446, 577, 1276, 1350, 57, 174, 72, 1261, 1081, 71, 59, 366, 146, 68, 178, 137, 1064, 161,
  95, 1306, 2097, 1315, 1337, 190, 341, 327, 2569, 1173, 367, 248, 314, 1150, 137, 310, 2235, 2111, 2090, 239]; // ms
const LOSS = 0.57;
// same URL, same luck on every run, so a failure can be replayed: a number in [0, 1) from the text (FNV-1a hash)
const luck = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32; };
const lateness = (url) => {
  let ms = PING[Math.floor(luck(url) * PING.length)];
  for (let i = 0; i < 3 && luck(url + i) < LOSS; i++) ms += 1000 * 2 ** i; // each lost try waits out TCP's resend timer: 1 s, 2 s, 4 s
  return ms;
};
const own = (url) => new URL(url.href ?? url).hostname === "localhost";
const flaky = (page) => page.route(own, async (r) => {
  await new Promise((done) => setTimeout(done, lateness(r.request().url())));
  await r.continue().catch(() => {}); // the test may be over by then
});
const quietCounter = (page) => page.route(COUNTER, (r) => (r.request().url().includes("/stream/") ? r.abort() : r.fulfill({ json: { value: 1337 } })));

test.describe("on a flaky phone network (57% packet loss)", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "one browser is enough for network timing");
  test.setTimeout(120_000);

  test("the lateness model matches the phone: most files a bit late, some seconds late", () => {
    const waits = Array.from({ length: 500 }, (_, i) => lateness(`http://localhost:4173/file${i}.js`));
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(57);
    expect(Math.max(...waits)).toBeLessThanOrEqual(Math.max(...PING) + 7000);
    expect(waits.filter((ms) => ms > 1000).length).toBeGreaterThan(150); // the long tail is there
  });

  test("homepage: every file late, some very late, and it all still arrives", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page);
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
    await offlineOutside(page);
    await flaky(page);
    await page.goto("/html/captcha.html", { waitUntil: "commit" });
    await expect(page.locator("main h2").first()).toBeVisible({ timeout: 60_000 });
    await page.locator(".escape").click();
    await expect(page).toHaveURL(/profile\.html$/, { timeout: 60_000 });
    await expect(page.locator("#project-list .project").first()).toBeAttached({ timeout: 60_000 });
    expect(errors).toEqual([]);
  });

  // One file never makes it (every resend lost). Whatever it was, the page still does its main job:
  // the homepage shows the rickroll, the captcha still lets you through (no loop back to it), the profile shows who this is.
  const LOST = {
    "/": ["js/i18n.js", "js/i18n/home.js", "js/ads.js", "js/visits.js", "css/ads.css", "assets/ads.json"],
    "/html/captcha.html": ["js/i18n.js", "js/i18n/captcha.js"],
    "/html/profile.html": ["js/i18n.js", "js/i18n/profile.js", "js/data.js", "js/main.js", "css/style.css", "assets/avatar.png"],
  };
  for (const [path, files] of Object.entries(LOST)) {
    for (const file of files) {
      test(`${path}: still does its job when ${file} never arrives`, async ({ page }) => {
        const errors = watchErrors(page);
        await offlineOutside(page);
        await quietCounter(page);
        await page.route((u) => own(u) && u.pathname.endsWith(file), (r) => r.abort("connectionreset"));
        if (path === "/html/profile.html") await letIn(page);
        await page.goto(path);
        if (path === "/") {
          await expect(page.locator("h1")).toContainText("WATCH ON YOUTUBE");
          await expect(page.locator('a[href="html/captcha.html"]')).toBeVisible();
        } else if (path.includes("captcha")) {
          await expect(page.locator("main h2").first()).toBeVisible();
          await page.locator(".escape").click();
          await expect(page).toHaveURL(/profile\.html$/);
          await page.waitForTimeout(500); // a redirect back would happen right away
          await expect(page).toHaveURL(/profile\.html$/);
        } else {
          await expect(page.locator("h1")).toContainText("wikiepeidia");
          if (!/data|main/.test(file)) await expect(page.locator("#project-list .project").first()).toBeAttached();
        }
        // without js/data.js there is nothing to list, and js/main.js says so in the console; nobody sees that
        if (file !== "js/data.js") expect(errors).toEqual([]);
      });
    }
  }

  test("the ~70 s blackout: the live counter picks up again when the connection comes back", async ({ page, context }) => {
    await offlineOutside(page);
    let streams = 0;
    await page.route(COUNTER, (r) => {
      if (!r.request().url().includes("/stream/")) return r.fulfill({ json: { value: 1337 } });
      streams++;
      // each stream sends one number and hangs up; retry: 300 ms instead of the browser's default 3 s, to keep the test short
      return r.fulfill({ contentType: "text/event-stream", body: `retry: 300\ndata: {"value":${streams === 1 ? 1338 : 1400}}\n\n` });
    });
    await page.goto("/");
    const said = page.locator("#visits .sr");
    await expect(said).toContainText("1,338");
    await context.setOffline(true);
    await page.waitForTimeout(3000); // a few reconnects fail while it's dark
    await context.setOffline(false);
    await expect(said).toContainText("1,400", { timeout: 15_000 });
  });
});
