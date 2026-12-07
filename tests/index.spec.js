// The rickroll page (index.html): Wix look-alike, both videos, YouTube-blocked fallback, the way out to the real profile.
const { test, expect } = require("@playwright/test");

const WIX_VIDEO = /video\.wixstatic\.com/;
const YT_EMBED = /youtube\.com\/embed\//;
const YT_ANY = /youtube\.com|ytimg\.com|googlevideo\.com|ggpht\.com/;

// A fake YouTube player page: answers the page's "listening" hello like the real one, or reports an embed error.
const fakePlayer = (reply) => `<script>
  addEventListener("message", () => parent.postMessage(JSON.stringify(${JSON.stringify(reply)}), "*"));
</script>`;

test.beforeEach(async ({ page }) => {
  await page.route(WIX_VIDEO, (r) => r.abort()); // never stream the 80 MB video in tests
});

test("looks like the old Wix page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Home | Mysite");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "https://www.wix.com/favicon.ico");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("WATCH ON YOUTUBE");
  await expect(page.locator(".wix-ad svg[aria-label=wix]")).toBeVisible();
  await expect(page.locator(".social a")).toHaveCount(3);
});

test("the whole Wix banner is one link to the Wix ad page and the button fills on hover", async ({ page }) => {
  await page.goto("/");
  const ad = page.locator(".wix-ad");
  await expect(ad).toHaveAttribute("href", /^https:\/\/www\.wix\.com\/lpviral\/enviral\?utm_campaign=vir_wixad_live/);
  await expect(ad).toHaveAttribute("target", "_blank");
  const go = ad.locator(".go");
  await expect(go).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await ad.hover({ position: { x: 5, y: 5 } }); // far left edge, nowhere near the button
  await expect(go).toHaveCSS("background-color", "rgb(22, 106, 234)");
  await expect(go).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("the banner stays stuck to the top while scrolling", async ({ page }) => {
  await page.goto("/");
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  expect((await page.locator(".wix-ad").boundingBox()).y).toBe(0);
});

test("background video asks for our own copy first, then falls back to the Wix copy", async ({ page }) => {
  const asked = [];
  page.on("request", (r) => /rickroll\.mp4|wixstatic\.com\/video/.test(r.url()) && asked.push(r.url()));
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ status: 404 })); // not downloaded yet
  await page.goto("/");
  await expect.poll(() => asked.length).toBeGreaterThanOrEqual(2);
  expect(asked[0]).toContain("assets/rickroll.mp4");
  expect(asked.slice(1).some((u) => WIX_VIDEO.test(u))).toBe(true);
});

test.describe("YouTube does not work", () => {
  test.beforeEach(async ({ page }) => page.clock.install());

  test("blocked by the network: the player is swapped for our own copy of the video", async ({ page }) => {
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("iframe#yt")).toHaveCount(1); // still waiting for YouTube
    await page.clock.runFor(6500);
    await expect(page.locator("video#yt")).toHaveCount(1);
    await expect(page.locator("iframe#yt")).toHaveCount(0);
    await expect(page.locator("video#yt source").first()).toHaveAttribute("src", "assets/rickroll.mp4");
  });

  test("replaced by a company block page: same fallback", async ({ page }) => {
    await page.route(YT_EMBED, (r) => r.fulfill({ contentType: "text/html", body: "<h1>Blocked by your IT department</h1>" }));
    await page.goto("/");
    await page.clock.runFor(6500);
    await expect(page.locator("video#yt")).toHaveCount(1);
  });

  test("the embed reports an error (video removed / embedding off): fallback right away", async ({ page }) => {
    await page.route(YT_EMBED, (r) => r.fulfill({ contentType: "text/html", body: fakePlayer({ event: "onError", info: 150 }) }));
    await page.goto("/");
    await page.clock.runFor(1000); // well before the 6 s timeout
    await expect(page.locator("video#yt")).toHaveCount(1);
  });

  test("slow but working player is NOT replaced", async ({ page }) => {
    await page.route(YT_EMBED, (r) => r.fulfill({ contentType: "text/html", body: fakePlayer({ event: "onReady" }) }));
    await page.goto("/");
    await page.clock.runFor(10000);
    await expect(page.locator("iframe#yt")).toHaveCount(1);
  });

  test("first click after the fallback turns the fallback's sound on too", async ({ page }) => {
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await page.clock.runFor(6500);
    await page.locator(".far").click();
    expect(await page.locator("video#yt").evaluate((el) => el.muted)).toBe(false);
  });
});

test.describe("sound", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(YT_EMBED, (r) => r.fulfill({ contentType: "text/html", body: fakePlayer({ event: "onReady" }) }));
  });
  const muted = (page) => page.locator("#rick").evaluate((el) => el.muted);

  test("starts muted, the first click anywhere turns it on", async ({ page }) => {
    await page.goto("/");
    expect(await muted(page)).toBe(true);
    await expect(page.locator("#sound")).toHaveText("🔇");
    await page.locator(".far").click();
    expect(await muted(page)).toBe(false);
    await expect(page.locator("#sound")).toHaveText("🔊");
    await expect(page.locator("#sound")).toHaveAttribute("aria-label", "Turn sound off");
  });

  test("a key press also counts as the first interaction", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    expect(await muted(page)).toBe(false);
  });

  test("the first click hitting the sound button toggles once, not twice", async ({ page }) => {
    await page.goto("/");
    await page.locator("#sound").click();
    expect(await muted(page)).toBe(false);
  });

  test("muting with the button is not undone by a later click elsewhere", async ({ page }) => {
    await page.goto("/");
    await page.locator("#sound").click(); // on
    await page.locator("#sound").click(); // off again
    await page.locator(".far").click();
    expect(await muted(page)).toBe(true);
  });
});

test("the real-profile button is a long scroll away and opens profile.html", async ({ page }) => {
  await page.goto("/");
  const real = page.getByRole("link", { name: "View my real profile" });
  await expect(real).not.toBeInViewport();
  await real.click(); // Playwright scrolls to it
  await expect(page).toHaveURL(/\/profile\.html$/);
  await expect(page.locator("h1")).toBeVisible();
});

test("phone screen: nothing sticks out sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  for (const sel of [".wix-ad", "#yt", ".social", ".box", ".box h1", ".real a"]) {
    const box = await page.locator(sel).boundingBox();
    expect(box.x, sel).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, sel).toBeLessThanOrEqual(390);
  }
});

// Needs the internet. Proves the real embed loads and plays from a normal web page, like on github.io.
test("@live the real YouTube video is embeddable and starts playing", async ({ page }) => {
  const reachable = await page.request
    .get("https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=WIfiOK6murs&format=json")
    .then((r) => r.ok(), () => false); // oEmbed answers 401 when embedding is turned off
  test.skip(!reachable, "YouTube is blocked on this network, or the video does not allow embedding");

  await page.addInitScript(() => {
    window.ytEvents = [];
    addEventListener("message", (e) => e.origin === "https://www.youtube.com" && ytEvents.push(JSON.parse(e.data)));
  });
  await page.goto("/");
  const events = () => page.evaluate(() => ytEvents);
  await expect.poll(async () => (await events()).some((e) => e.event === "onReady"), { timeout: 20000 }).toBe(true);
  // playerState 1 = playing (muted autoplay)
  await expect.poll(async () => (await events()).some((e) => e.info?.playerState === 1), { timeout: 20000 }).toBe(true);
  expect((await events()).filter((e) => e.event === "onError")).toEqual([]);
  await expect(page.locator("iframe#yt")).toHaveCount(1);
});
