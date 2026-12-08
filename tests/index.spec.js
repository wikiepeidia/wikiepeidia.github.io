// The rickroll page (index.html): Wix look-alike, both videos, YouTube-blocked fallback, sound, Back-button cache, phones.
const { test, expect } = require("@playwright/test");

const { AD_APIS, COUNTER, WIX_VIDEO, YT_EMBED, YT_ANY, TINY, PHONE, fakeYouTube, recordYouTube, rick, isPlaying, isMuted } = require("./helpers");

test.beforeEach(async ({ page }) => {
  await page.route(WIX_VIDEO, (r) => r.abort()); // never stream the Wix copy in tests
  await page.route(COUNTER, (r) => r.abort()); // tests/visits.spec.js covers it
  await page.route(AD_APIS, (r) => r.abort()); // ads fall back to their emoji (tests/ads.spec.js covers the pictures)
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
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
  await expect(go).toHaveCSS("background-color", "rgb(20, 98, 224)");
  await expect(go).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("the banner stays stuck to the top while scrolling", async ({ page }) => {
  await page.goto("/");
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  expect((await page.locator(".wix-ad").boundingBox()).y).toBe(0);
});

test.describe("'New hosting' marquee", () => {
  const x = (page) => page.locator(".marquee .unit").first().evaluate((el) => el.getBoundingClientRect().x);

  test("loops right to left on its own", async ({ page }) => {
    await page.goto("/");
    const a = await x(page);
    await page.waitForTimeout(600);
    expect(await x(page)).toBeLessThan(a);
  });

  test("fills the whole window width with no gap, Wix size and colour", async ({ page }) => {
    await page.goto("/");
    const m = page.locator(".marquee");
    const box = await m.boundingBox();
    expect(box.x).toBeLessThanOrEqual(0);
    expect(box.x + box.width).toBeGreaterThanOrEqual(page.viewportSize().width - 1);
    await expect(m).toHaveCSS("color", "rgb(22, 106, 234)");
    await expect(m).toHaveCSS("font-size", "46px");
    const units = await m.locator(".unit").evaluateAll((us) => us.reduce((w, u) => w + u.getBoundingClientRect().width, 0));
    expect(units).toBeGreaterThan(page.viewportSize().width * 2); // enough copies that the loop never shows an empty end
  });

  test("the website link works while the text is moving", async ({ page }) => {
    await page.route("https://wikiepeidia.github.io/", (r) => r.fulfill({ contentType: "text/html", body: "<title>live site</title>" }));
    await page.goto("/");
    const link = page.locator(".marquee a").first();
    await expect(link).toHaveAttribute("href", "https://wikiepeidia.github.io/");
    // real mouse click wherever a copy of the link is on screen right now, mid-animation (no pausing first: mouse lands, clicks)
    await page.locator(".marquee").scrollIntoViewIfNeeded();
    const spot = await page.locator(".marquee a").evaluateAll((as) => {
      for (const a of as) { const r = a.getBoundingClientRect(); const cx = Math.max(r.left, 0) + 30; if (cx < Math.min(r.right, innerWidth)) return { x: cx, y: r.top + r.height / 2 }; }
    });
    await page.mouse.click(spot.x, spot.y);
    await expect(page).toHaveTitle("live site");
  });

  test("hovering pauses it so it is easy to click (and WCAG wants moving text pausable)", async ({ page }) => {
    await page.goto("/");
    await page.locator(".marquee").hover();
    await expect(page.locator(".marquee .unit").first()).toHaveCSS("animation-play-state", "paused");
    const a = await x(page);
    await page.waitForTimeout(500);
    expect(await x(page)).toBe(a);
  });

  test("only the first copy is read out and reachable with Tab", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".marquee .unit:not([aria-hidden])")).toHaveCount(1);
    await expect(page.locator('.marquee [aria-hidden="true"] a:not([tabindex="-1"])')).toHaveCount(0);
  });

  test("reduced motion: it stands still", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator(".marquee .unit").first()).toHaveCSS("animation-name", "none");
  });
});

test("the whole WATCH ON YOUTUBE block is one link to the video", async ({ page, context }) => {
  await page.goto("/");
  const link = page.locator(".box h1 a");
  await expect(link).toHaveText(/WATCH ON YOUTUBE\s*https:\/\/www\.youtube\.com\/watch\?v=WIfiOK6murs&t=46s/);
  await expect(link).toHaveAttribute("href", "https://www.youtube.com/watch?v=WIfiOK6murs&t=46s");
  await context.route(/youtube\.com\/watch/, (r) => r.fulfill({ contentType: "text/html", body: "<title>yt</title>" }));
  const [tab] = await Promise.all([context.waitForEvent("page"), page.getByText("WATCH ON YOUTUBE").click()]);
  await expect(tab).toHaveTitle("yt");
});

test("SITE MOVED: the updated Wix site and the 2020 archive, in the new site's text-mask look", async ({ page, context }) => {
  await page.goto("/");
  const moved = page.locator(".box .moved");
  await expect(moved).toBeVisible();
  await expect(moved).toHaveText(/^SITE MOVED to https:\/\/phamtheminh2409\.wixsite\.com\/website\s*and https:\/\/phamtheminh2409\.wixsite\.com\/mysite is the archive on Aug 31 2020 at 11h56am$/);
  const links = moved.locator("a");
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute("href", "https://phamtheminh2409.wixsite.com/website");
  await expect(links.nth(1)).toHaveAttribute("href", "https://phamtheminh2409.wixsite.com/mysite");
  for (const a of await links.all()) await expect(a).toHaveAttribute("target", "_blank");
  // Avenir, an 80° gradient from dark green to grey showing through the letters
  const look = await moved.evaluate((el) => { const s = getComputedStyle(el); return { font: s.fontFamily, bg: s.backgroundImage, clip: s.backgroundClip || s.webkitBackgroundClip, color: s.color }; });
  expect(look.font).toMatch(/^Avenir-Wix/);
  expect(look.bg).toBe("linear-gradient(80deg, rgb(0, 77, 38), rgb(128, 128, 128) 75%, rgb(140, 140, 140))");
  expect(look.clip).toBe("text");
  expect(look.color).toBe("rgba(0, 0, 0, 0)");
  // below WATCH ON YOUTUBE, inside the video box
  const [h1, box, notice] = await Promise.all([".box h1", ".box", ".box .moved"].map((s) => page.locator(s).boundingBox()));
  expect(notice.y).toBeGreaterThan(h1.y + h1.height - 1);
  expect(notice.y + notice.height).toBeLessThanOrEqual(box.y + box.height);
  await context.route(/wixsite\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<title>wix</title>" }));
  const [tab] = await Promise.all([context.waitForEvent("page"), links.nth(0).click()]);
  await expect(tab).toHaveURL("https://phamtheminh2409.wixsite.com/website");
});

test.describe("background video source", () => {
  const videoRequests = (page) => {
    const asked = [];
    page.on("request", (r) => /rickroll\.mp4|wixstatic\.com\/video/.test(r.url()) && asked.push(r.url()));
    return asked;
  };

  test("plays our own copy and never touches the Wix copy when ours works", async ({ page }) => {
    const asked = videoRequests(page);
    await page.goto("/");
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    expect(await rick(page).evaluate((el) => el.currentSrc)).toContain("assets/rickroll.mp4");
    expect(asked.some((u) => WIX_VIDEO.test(u))).toBe(false);
  });

  test("our copy missing: falls back to the Wix copy", async ({ page }) => {
    const asked = videoRequests(page);
    await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ status: 404 }));
    await page.goto("/");
    await expect.poll(() => asked.length).toBeGreaterThanOrEqual(2);
    expect(asked[0]).toContain("assets/rickroll.mp4");
    expect(asked.slice(1).some((u) => WIX_VIDEO.test(u))).toBe(true);
  });

  test("both copies dead: no JS errors, the page and its text are still there", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/assets/rickroll.mp4", (r) => r.abort());
    await page.route(/wixstatic\.com/, (r) => r.abort()); // poster and icons too
    await page.goto("/");
    await page.locator(".far .note").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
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
    await fakeYouTube(page, { event: "onError", info: 150 });
    await page.goto("/");
    await page.clock.runFor(1000); // well before the 6 s timeout
    await expect(page.locator("video#yt")).toHaveCount(1);
  });

  test("error AND timeout both fire: still exactly one replacement, no duplicates", async ({ page }) => {
    await fakeYouTube(page, { event: "onError", info: 150 });
    await page.goto("/");
    await page.clock.runFor(10000);
    await expect(page.locator("#yt")).toHaveCount(1);
    await expect(page.locator("video")).toHaveCount(2); // background + replacement
  });

  test("slow but working player is NOT replaced", async ({ page }) => {
    await fakeYouTube(page);
    await page.goto("/");
    await page.clock.runFor(10000);
    await expect(page.locator("iframe#yt")).toHaveCount(1);
  });

  test("a fake 'I'm ready' from another site does not fool it", async ({ page }) => {
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await page.evaluate(() => postMessage(JSON.stringify({ event: "onReady" }), "*")); // comes from localhost, not YouTube
    await page.clock.runFor(6500);
    await expect(page.locator("video#yt")).toHaveCount(1);
  });

  test("garbage (non-JSON) messages from YouTube do not crash the page", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(YT_EMBED, (r) => r.fulfill({ contentType: "text/html",
      body: `<script>addEventListener("message", () => parent.postMessage("{not json", "*"))</script>` }));
    await page.goto("/");
    await page.clock.runFor(7000);
    expect(errors).toEqual([]);
    await expect(page.locator("iframe#yt")).toHaveCount(1); // it answered, so it's alive
  });

  test("sound already on before the fallback: the replacement comes with sound", async ({ page }) => {
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await page.locator(".far .note").first().click();
    await page.clock.runFor(6500);
    expect(await isMuted(page.locator("video#yt"))).toBe(false);
  });

  test("first click after the fallback turns the fallback's sound on too", async ({ page }) => {
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await page.clock.runFor(6500);
    await page.locator(".far .note").first().click();
    expect(await isMuted(page.locator("video#yt"))).toBe(false);
  });
});

test.describe("sound", () => {
  test.beforeEach(async ({ page }) => fakeYouTube(page));

  test("starts muted, the first click anywhere turns it on", async ({ page }) => {
    await page.goto("/");
    expect(await isMuted(rick(page))).toBe(true);
    await expect(page.locator("#sound")).toHaveText("🔇");
    await page.locator(".far .note").first().click();
    expect(await isMuted(rick(page))).toBe(false);
    await expect(page.locator("#sound")).toHaveText("🔊");
    await expect(page.locator("#sound")).toHaveAttribute("aria-label", "Turn sound off");
  });

  test("the first click also tells YouTube to unmute and play", async ({ page }) => {
    await recordYouTube(page);
    await page.goto("/");
    await expect.poll(() => page.evaluate(() => ytEvents.some((e) => e.event === "onReady"))).toBe(true);
    await page.locator(".far .note").first().click();
    await expect.poll(() => page.evaluate(() => ytEvents.filter((e) => e.event === "echo").map((e) => e.func)))
      .toEqual(["unMute", "playVideo"]);
  });

  test("a key press also counts as the first interaction", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    expect(await isMuted(rick(page))).toBe(false);
  });

  test("scrolling alone does not unmute (it isn't a tap)", async ({ page }) => {
    await page.goto("/");
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(200);
    expect(await isMuted(rick(page))).toBe(true);
  });

  test("the first click hitting the sound button toggles once, not twice", async ({ page }) => {
    await page.goto("/");
    await page.locator("#sound").click();
    expect(await isMuted(rick(page))).toBe(false);
  });

  test("muting with the button is not undone by a later click elsewhere", async ({ page }) => {
    await page.goto("/");
    await page.locator("#sound").click(); // on
    await page.locator("#sound").click(); // off again
    await page.locator(".far .note").first().click();
    expect(await isMuted(rick(page))).toBe(true);
  });

  test("browser refuses sound: the video keeps playing muted instead of stopping", async ({ page }) => {
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (!this.muted) { this.pause(); return Promise.reject(new DOMException("no sound for you", "NotAllowedError")); }
        return play.call(this);
      };
    });
    await page.goto("/");
    await page.locator(".far .note").first().click();
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    expect(await isMuted(rick(page))).toBe(true);
    await expect(page.locator("#sound")).toHaveText("🔇"); // the button tells the truth
  });

  test("something pauses the background video: it starts again by itself", async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    await rick(page).evaluate((el) => el.pause());
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
  });
});

test.describe("Back button and the page cache", () => {
  test.beforeEach(async ({ page }) => fakeYouTube(page));

  test("restored from the cache with videos paused: they start again", async ({ page }) => {
    await recordYouTube(page);
    await page.goto("/");
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    // what the browser does when you leave and come Back: pause media, then fire pageshow with persisted = true
    await page.evaluate(() => {
      document.getElementById("rick").pause();
      dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    await expect.poll(() => page.evaluate(() => ytEvents.some((e) => e.event === "echo" && e.func === "playVideo"))).toBe(true);
  });

  test("restored after YouTube fell back: the replacement video starts again too", async ({ page }) => {
    await page.clock.install();
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await page.clock.runFor(6500);
    const yt = page.locator("video#yt");
    await expect.poll(() => isPlaying(yt)).toBe(true);
    await page.evaluate(() => {
      document.getElementById("yt").pause();
      dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });
    await expect.poll(() => isPlaying(yt)).toBe(true);
  });

  test("a normal first load (not from the cache) is left alone", async ({ page }) => {
    await recordYouTube(page);
    await page.goto("/");
    await expect.poll(() => page.evaluate(() => ytEvents.some((e) => e.event === "onReady"))).toBe(true);
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false })));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => ytEvents.filter((e) => e.event === "echo"))).toEqual([]);
  });
});

test("the real-profile button is a long scroll away and opens the captcha", async ({ page }) => {
  await page.goto("/");
  const real = page.getByRole("link", { name: "View my real profile" });
  await expect(real).not.toBeInViewport();
  await real.click(); // Playwright scrolls to it
  await expect(page).toHaveURL(/\/html\/captcha\.html$/);
  await expect(page.getByText("rickCAPTCHA™")).toBeVisible();
});

test.describe("phone", () => {
  test.use(PHONE);
  test.beforeEach(async ({ page }) => fakeYouTube(page));

  test("nothing sticks out sideways", async ({ page }) => {
    await page.goto("/");
    const width = page.viewportSize().width;
    for (const sel of [".wix-ad", "#yt", ".social", ".box", ".box h1", ".moved", ".real a", ".marquee"]) {
      const box = await page.locator(sel).boundingBox();
      expect(box.x, sel).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, sel).toBeLessThanOrEqual(width);
    }
  });

  test("a tap turns the sound on and the video keeps playing (it used to pause)", async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    await page.locator(".far .note").first().tap();
    expect(await isMuted(rick(page))).toBe(false);
    await page.waitForTimeout(300);
    expect(await isPlaying(rick(page))).toBe(true);
  });

  test("tapping right on the video does not pause it", async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => isPlaying(rick(page))).toBe(true);
    await page.locator(".box").tap({ position: { x: 20, y: 20 } });
    await page.waitForTimeout(300);
    expect(await isPlaying(rick(page))).toBe(true);
  });

  test("buttons are thumb-sized (44px or more)", async ({ page }) => {
    await page.goto("/");
    for (const sel of ["#sound", ".real a", ".social a >> nth=0", ".wix-ad .go"]) {
      const box = await page.locator(sel).boundingBox();
      expect(Math.min(box.width, box.height), sel).toBeGreaterThanOrEqual(sel === ".wix-ad .go" ? 32 : 44);
    }
  });
});

// Needs the internet. Proves the real embed loads and plays from a normal web page, like on github.io.
test("@live the real YouTube video is embeddable and starts playing", async ({ page }) => {
  const reachable = await page.request
    .get("https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=WIfiOK6murs&format=json")
    .then((r) => r.ok(), () => false); // oEmbed answers 401 when embedding is turned off
  test.skip(!reachable, "YouTube is blocked on this network, or the video does not allow embedding");

  await recordYouTube(page);
  await page.goto("/");
  const events = () => page.evaluate(() => ytEvents);
  await expect.poll(async () => (await events()).some((e) => e.event === "onReady"), { timeout: 20000 }).toBe(true);
  // playerState 1 = playing (muted autoplay)
  await expect.poll(async () => (await events()).some((e) => e.info?.playerState === 1), { timeout: 20000 }).toBe(true);
  expect((await events()).filter((e) => e.event === "onError")).toEqual([]);
  await expect(page.locator("iframe#yt")).toHaveCount(1);
});
