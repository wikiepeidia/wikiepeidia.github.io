// The parody ad wall on the homepage (js/ads.js + assets/ads.json): funny, random, clearly fake, never a scam.
const { test, expect } = require("@playwright/test");
const path = require("path");
const ADS = require("../assets/ads.json");
const { AD_APIS, COUNTER, WIX_VIDEO, TINY, PHONE, fakeYouTube } = require("./helpers");

const PIXEL = path.join(__dirname, "fixtures", "pixel.png");
const RICK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const WIX = "https://phamtheminh2409.wixsite.com/mysite";
// wikiepeidia's own places: the only links an ad may have besides the rickroll (js/ads.js GO)
const OWN = [WIX, "https://phamtheminh2409.wixsite.com/website", "https://dtichoai.wixsite.com/windowsxp", "https://dtichoai.wixsite.com/roblox", "https://phamtheminh2409.wixsite.com/wikiepeidiashop",
  "https://scratch.mit.edu/users/phamtheminh/", "https://www.roblox.com/users/186311650/profile",
  ...["wikiepeidia", "chuchoagaran", "ptm2409temp", "PROJECT_ACCOUNTS"].map((c) => `https://www.youtube.com/@${c}`),
  ...["A-yt1UTzRFM", "e4S8x04DYkg", "uGXnbzjt1yE", "x83fFtAHtUk", "K-t_3nd1WNQ"].map((id) => `https://www.youtube.com/watch?v=${id}`)];
const STYLES = ["saas", "infomercial", "luxury", "y2k", "corporate", "retro", "pastel"];
const KINDS = ["cat", "catsays", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "memegen", "status", "thumb", "any"];
const SLOTS = 13;

const ad = (over = {}) => ({ id: 1, style: "saas", brand: "Test Co", headline: "Buy nothing", body: "It's free.",
  cta: "Do it", punch: "Got you.", img: "photo", emoji: "🧪", ...over });

// every image API answers with a tiny local picture
const fakeApis = (page, { meme = {} } = {}) => page.route(AD_APIS, (r) => {
  const url = r.request().url();
  if (url.startsWith("https://dog.ceo/api/")) return r.fulfill({ json: { message: "https://images.dog.ceo/breeds/test.jpg", status: "success" } });
  if (url.startsWith("https://randomfox.ca/floof")) return r.fulfill({ json: { image: "https://randomfox.ca/images/1.jpg" } });
  if (url.startsWith("https://api.imgflip.com/")) return r.fulfill({ json: { success: true, data: { memes: [{ name: "Drake Hotline Bling", url: "https://i.imgflip.com/30b1gx.jpg" }] } } });
  if (url.startsWith("https://meme-api.com/")) return r.fulfill({ json: { title: "Zero drama", url: "https://i.redd.it/test.png", nsfw: false, spoiler: false, ...meme } });
  return r.fulfill({ path: PIXEL, contentType: "image/png" });
});
const serveAds = (page, list) => page.route("**/assets/ads.json", (r) => r.fulfill({ json: list }));
const scrollAll = async (page) => {
  for (let y = 0; ; y += 500) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // let the page see it, like a real scroll
    if (y > (await page.evaluate(() => document.documentElement.scrollHeight))) break;
  }
};
const ready = (page) => expect(page.locator("#ads[data-ready]")).toBeAttached();

test.beforeEach(async ({ page }) => {
  await page.route(WIX_VIDEO, (r) => r.abort());
  await page.route(COUNTER, (r) => r.abort());
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
  await fakeYouTube(page);
});

test.describe("assets/ads.json", () => {
  test("about 100 ads, every one complete and unique", () => {
    expect(ADS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(ADS.map((a) => a.id)).size).toBe(ADS.length);
    expect(new Set(ADS.map((a) => a.headline)).size).toBe(ADS.length);
    for (const a of ADS) {
      for (const k of ["brand", "headline", "body", "cta", "punch", "emoji"]) expect(a[k], `${a.id}.${k}`).toEqual(expect.any(String));
      expect(STYLES, `${a.id}.style`).toContain(a.style);
      expect(KINDS, `${a.id}.img`).toContain(a.img);
      if (a.img === "catsays" || a.img === "memegen") expect(a.says, `${a.id}.says`).toBeTruthy();
      if (a.img === "memegen") expect(a.says.split(" / ").length, `${a.id}.says: top / bottom`).toBe(2);
      if (a.img === "thumb") expect(a.go, `${a.id}.go: a video to show`).toMatch(/^[\w-]{11}$/);
      // short enough to fit a 320x100 banner without spilling
      expect(a.headline.length, `${a.id}.headline`).toBeLessThanOrEqual(70);
      expect(a.body.length, `${a.id}.body`).toBeLessThanOrEqual(110);
      expect(a.cta.length, `${a.id}.cta`).toBeLessThanOrEqual(24);
    }
  });

  test("funny, not a scam: no links, no asking for money or personal details, no fake warnings", () => {
    const BAIT = /https?:|www\.|password|credit card|card number|bank|social security|ssn\b|you('ve| have)? won (a|an|the|\$)|winner|virus|infected|verify your account|log ?in\b|sign ?in\b|wallet|gift card|act now|urgent|phone number|address/i;
    for (const a of ADS) {
      const text = [a.brand, a.headline, a.body, a.cta, a.punch, a.says].filter(Boolean).join(" ");
      expect(text, `ad ${a.id}`).not.toMatch(BAIT);
    }
  });

  test("a good mix: every look and every picture source is used, and some ads rickroll", () => {
    for (const s of STYLES) expect(ADS.some((a) => a.style === s), s).toBe(true);
    for (const k of KINDS) expect(ADS.some((a) => a.img === k), k).toBe(true);
    expect(ADS.filter((a) => a.rick).length).toBeGreaterThanOrEqual(3);
    expect(ADS.some((a) => /ENTERPRISE.*CHATGPT/i.test(a.headline))).toBe(true);
  });
});

test.describe("the ad wall", () => {
  test.beforeEach(async ({ page }) => page.route(AD_APIS, (r) => r.abort()));

  test(`${SLOTS} different ads, each tagged "Ad" (and a parody for screen readers) with 'why' and close buttons`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await ready(page);
    const ads = page.locator("#ads .ad");
    await expect(ads).toHaveCount(SLOTS);
    const ids = await ads.evaluateAll((els) => els.map((e) => e.dataset.id));
    expect(new Set(ids).size).toBe(SLOTS);
    for (const a of await ads.all()) {
      await expect(a).toHaveAttribute("aria-label", /^Parody ad: /);
      await expect(a.locator(".ad-tag")).toHaveText("Ad");
      await expect(a.getByRole("button", { name: "Close ad" })).toBeVisible();
      await expect(a.getByRole("button", { name: "Why am I seeing this ad?" })).toBeVisible();
    }
    for (const size of ["square", "leaderboard", "skyscraper", "mobile"]) await expect(page.locator(`.ad-${size}`).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("every ad that links somewhere goes to one of wikiepeidia's own places", async ({ page }) => {
    await page.goto("/");
    const GO = await page.evaluate(() => ADS.GO);
    expect(Object.values(GO).sort()).toEqual([...OWN].sort());
    for (const a of ADS.filter((a) => "go" in a)) expect(Object.keys(GO), `${a.id}.go`).toContain(a.go);
    // each of the places the user asked for has at least one ad
    for (const go of ["wix", "website", "xp", "robloxsite", "shop", "scratch", "roblox", "wikiepeidia", "chuchoagaran", "ptm2409temp", "PROJECT_ACCOUNTS", "e4S8x04DYkg", "uGXnbzjt1yE", "x83fFtAHtUk", "A-yt1UTzRFM"])
      expect(ADS.some((a) => a.go === go), go).toBe(true);
  });

  test("ads about the channels, games and old sites open them in a new tab, and still tell the joke", async ({ page, context }) => {
    await context.route(/scratch\.mit\.edu|youtube\.com|roblox\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<title>elsewhere</title>" }));
    await serveAds(page, [ad({ go: "scratch", cta: "Play on Scratch", punch: "Opens Scratch." })]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    const [tab] = await Promise.all([context.waitForEvent("page"), first.getByRole("link", { name: /Play on Scratch/ }).click()]);
    await expect(tab).toHaveURL("https://scratch.mit.edu/users/phamtheminh/");
    await expect(first.locator(".ad-punch")).toHaveText("Opens Scratch.");
  });

  for (const go of ["toString", "__proto__", "https://example.com/", "javascript:alert(1)", "nowhere"]) {
    test(`an ad with go: ${JSON.stringify(go)} gets no link, just the joke button`, async ({ page }) => {
      await serveAds(page, [ad({ go })]);
      await page.goto("/");
      await ready(page);
      await expect(page.locator("#ads a")).toHaveCount(0);
      await expect(page.locator("#ads .ad").first().getByRole("button", { name: "Do it" })).toBeVisible();
    });
  }

  test("the only places an ad can take you are the rickroll and wikiepeidia's own places, and nothing asks you to type anything", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    for (const a of await page.locator("#ads a").all()) {
      expect([RICK, ...OWN]).toContain(await a.getAttribute("href"));
      await expect(a).toHaveAttribute("target", "_blank");
      await expect(a).toHaveAttribute("rel", "noreferrer");
    }
    await expect(page.locator("#ads form, #ads input, #ads textarea, #ads select")).toHaveCount(0);
  });

  test("the button tells the joke instead of selling anything", async ({ page }) => {
    await serveAds(page, [ad({ punch: "There is no product." })]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    await expect(first.locator(".ad-punch")).toBeHidden();
    await first.getByRole("button", { name: "Do it" }).click();
    await expect(first.locator(".ad-punch")).toHaveText("There is no product.");
    await expect(page).toHaveURL(/\/$/); // still here
  });

  test("the Wix museum ad opens the original 2020 Wix site in a new tab, and still tells the joke", async ({ page, context }) => {
    await context.route(/wixsite\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<title>Mysite</title>" }));
    const museum = ADS.find((a) => a.go === "wix");
    expect(museum.headline).toMatch(/ORIGINAL RICKROLL SITE \(ARCHIVE, 2020\)/);
    expect(museum.body).toMatch(/Archived 31\/8\/2020 at 11:56 AM/);
    await serveAds(page, [museum]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    const [tab] = await Promise.all([context.waitForEvent("page"), first.getByRole("link", { name: /Visit the original/ }).click()]);
    await expect(tab).toHaveURL(WIX);
    await expect(first.locator(".ad-punch")).toHaveText(museum.punch);
    await expect(page).toHaveURL(/\/$/);
  });

  test("rickroll ads link to the song in a new tab, and still tell the joke", async ({ page, context }) => {
    await context.route(/youtube\.com\/watch/, (r) => r.fulfill({ contentType: "text/html", body: "<title>rick</title>" }));
    await serveAds(page, [ad({ rick: true, cta: "Claim tickets", punch: "You know the rules." })]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    const [tab] = await Promise.all([context.waitForEvent("page"), first.getByRole("link", { name: /Claim tickets/ }).click()]);
    await expect(tab).toHaveURL(RICK);
    await expect(first.locator(".ad-punch")).toHaveText("You know the rules.");
    await expect(page).toHaveURL(/\/$/);
  });

  test("'why this ad' opens and closes, and says it's a parody", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    const why = first.getByRole("button", { name: "Why am I seeing this ad?" });
    await expect(why).toHaveAttribute("aria-expanded", "false");
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(first.locator(".ad-why")).toContainText("nothing here is for sale");
    await why.click();
    await expect(first.locator(".ad-why")).toBeHidden();
  });

  test("closing an ad gets you a different one, and keyboard focus stays put", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const slot = page.locator(".ad-slot").first();
    const before = await slot.locator(".ad").getAttribute("data-id");
    const shown = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));
    await slot.getByRole("button", { name: "Close ad" }).focus();
    await page.keyboard.press("Enter");
    await expect(slot.getByRole("status")).toHaveText(/Ad closed/);
    await expect(slot).toBeFocused();
    await expect(slot.locator(".ad")).toBeVisible();
    const after = await slot.locator(".ad").getAttribute("data-id");
    expect(after).not.toBe(before);
    expect(shown).not.toContain(after); // a fresh one from the deck, not a repeat
  });

  test("closing the same slot again and again never breaks it", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const slot = page.locator(".ad-slot").first();
    for (let i = 0; i < 4; i++) {
      await slot.getByRole("button", { name: "Close ad" }).click();
      await expect(slot.locator(".ad")).toHaveCount(1);
    }
  });

  test("text from ads.json is shown as text, never run as HTML", async ({ page }) => {
    await serveAds(page, [ad({ headline: '<img src=x onerror="window.pwned=1">', brand: '"><b>bold</b>', style: '"><script>window.pwned=2</script>' })]);
    await page.goto("/");
    await ready(page);
    await expect(page.locator("#ads .ad-h").first()).toHaveText('<img src=x onerror="window.pwned=1">');
    await expect(page.locator("#ads b")).toHaveCount(0);
    expect(await page.evaluate(() => window.pwned)).toBeUndefined();
  });

  test("broken entries in ads.json are skipped", async ({ page }) => {
    await serveAds(page, [null, { id: 9 }, ad({ id: 2, headline: "The only good one" })]);
    await page.goto("/");
    await ready(page);
    await expect(page.locator("#ads .ad-h")).toHaveText(Array(SLOTS).fill("The only good one"));
  });

  for (const [why, reply] of [["missing", { status: 404 }], ["not JSON", { body: "<html>oops" }], ["empty", { json: [] }]]) {
    test(`ads.json ${why}: no ads, no errors, the way down still works`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/assets/ads.json", (r) => r.fulfill(reply));
      await page.goto("/");
      await expect(page.locator(".ad-slot")).toHaveCount(0);
      await expect(page.locator("#ads .note").first()).toHaveText("keep scrolling...");
      await expect(page.getByRole("link", { name: "View my real profile" })).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});

test.describe("random pictures", () => {
  test("only asked for when an ad scrolls near the screen", async ({ page }) => {
    const asked = [];
    await fakeApis(page);
    page.on("request", (r) => AD_APIS.test(r.url()) && asked.push(r.url()));
    await page.goto("/");
    await ready(page);
    await page.waitForTimeout(500);
    expect(asked).toEqual([]); // the wall is below the fold
    await scrollAll(page);
    await expect.poll(() => asked.length).toBeGreaterThan(0);
  });

  test("every ad gets its picture when the APIs work", async ({ page }) => {
    await fakeApis(page);
    await page.goto("/");
    await ready(page);
    await scrollAll(page);
    await expect(page.locator("#ads .ad-img img.in")).toHaveCount(SLOTS);
    for (const img of await page.locator("#ads .ad-img img").all()) {
      await expect(img).toHaveAttribute("alt", /^(A random|Meme|HTTP \d{3}, explained by a (cat|dog)$|Video thumbnail$)/);
      await expect(img).toHaveAttribute("src", /^https:\/\//);
    }
  });

  test("every API blocked (school or office network): each ad shows its emoji, no broken pictures, no errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await ready(page);
    await scrollAll(page);
    await page.waitForTimeout(500);
    await expect(page.locator("#ads .ad-img img")).toHaveCount(0);
    for (const e of await page.locator("#ads .ad-emoji").all()) await expect(e).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("an API that answers but whose picture is gone: the emoji stays", async ({ page }) => {
    await serveAds(page, [ad({ img: "dog" })]);
    await page.route(AD_APIS, (r) => r.request().url().startsWith("https://dog.ceo/api/")
      ? r.fulfill({ json: { message: "https://images.dog.ceo/gone.jpg" } })
      : r.fulfill({ status: 404 }));
    await page.goto("/");
    await ready(page);
    await scrollAll(page);
    await page.waitForTimeout(500);
    await expect(page.locator("#ads .ad-img img")).toHaveCount(0);
    await expect(page.locator("#ads .ad-emoji").first()).toBeVisible();
  });

  test("each source builds the right picture, and bad API answers are refused", async ({ page }) => {
    await fakeApis(page);
    await page.goto("/");
    const src = (kind, ad) => page.evaluate(([k, a]) => ADS.imageFor(k, 600, 300, a).then((i) => i.src, (e) => `refused: ${e.message}`), [kind, ad]);
    expect(await src("cat")).toMatch(/^https:\/\/cataas\.com\/cat\?width=600&height=300&r=/);
    expect(await src("catsays", { says: "git push" })).toMatch(/^https:\/\/cataas\.com\/cat\/says\/git%20push\?/);
    expect(await src("catsays", {})).toMatch(/^https:\/\/cataas\.com\/cat\?/); // nothing to say: a plain cat
    expect(await src("photo")).toMatch(/^https:\/\/picsum\.photos\/seed\/\w+\/600\/300$/);
    expect(await src("duck")).toMatch(/^https:\/\/random-d\.uk\/api\/randomimg\?r=/);
    expect(await src("dog")).toBe("https://images.dog.ceo/breeds/test.jpg");
    expect(await src("fox")).toBe("https://randomfox.ca/images/1.jpg");
    expect(await src("meme")).toBe("https://i.redd.it/test.png");
    expect(await src("devmeme")).toBe("https://i.redd.it/test.png");
    expect(await src("robloxmeme")).toBe("https://i.redd.it/test.png");
    expect(await src("imgflip")).toBe("https://i.imgflip.com/30b1gx.jpg");
    // memegen: the ad's own two lines, in memegen's escapes (space _, _ __, - --, ? ~q, / ~s, " '')
    expect(await src("memegen", { meme: "drake", says: 'one song / 30 songs? at_once - "a/b"' }))
      .toBe("https://api.memegen.link/images/drake/one_song/30_songs~q_at__once_--_''a~sb''.png?width=600");
    expect(await src("memegen", { meme: "not-a-template", says: "a / b" })).toMatch(/^https:\/\/api\.memegen\.link\/images\/rollsafe\/a\/b\.png/);
    expect(await src("memegen", { meme: "drake" })).not.toMatch(/memegen/); // nothing to say: any other picture
    expect(await src("status")).toMatch(/^https:\/\/http\.(cat|dog)\/\d{3}\.jpg$/);
    expect(await src("status", { code: 301 })).toMatch(/^https:\/\/http\.(cat|dog)\/301\.jpg$/); // "Moved Permanently", for the site that moved
    expect(await src("status", { code: 999 })).toMatch(/\/\d{3}\.jpg$/);
    expect(await src("thumb", { go: "e4S8x04DYkg" })).toBe("https://i.ytimg.com/vi/e4S8x04DYkg/mqdefault.jpg");
    expect(await src("thumb", { go: "scratch" })).not.toMatch(/ytimg/); // not a video: any other picture
    expect(await src("nonsense")).toMatch(/^https:\/\//); // unknown kind: any source
    // every call is a new picture (a new random URL), so the same ad never shows the same image twice
    expect(await src("cat")).not.toBe(await src("cat"));
  });

  for (const [what, meme] of [["NSFW", { nsfw: true }], ["spoiler", { spoiler: true }], ["non-https", { url: "http://i.redd.it/x.png" }], ["script URL", { url: "javascript:alert(1)" }]]) {
    test(`a ${what} meme is never shown`, async ({ page }) => {
      await fakeApis(page, { meme });
      await page.goto("/");
      const got = await page.evaluate(() => ADS.imageFor("meme", 600, 300).then((i) => i.src, () => "refused"));
      expect(got).toBe("refused");
    });
  }

  test("a slow API gives up instead of hanging (the emoji stays)", async ({ page }) => {
    await page.clock.install();
    await page.route(AD_APIS, () => {}); // never answers
    await page.goto("/");
    const p = page.evaluate(() => ADS.imageFor("dog", 600, 300).then(() => "ok", () => "gave up"));
    await page.clock.runFor(7000);
    expect(await p).toBe("gave up");
  });
});

test.describe("phone", () => {
  test.use(PHONE);
  test.beforeEach(async ({ page }) => fakeApis(page));

  test("every ad fits the screen and nothing scrolls sideways", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await scrollAll(page);
    const width = page.viewportSize().width;
    for (const a of await page.locator("#ads .ad").all()) {
      const b = await a.boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width + 0.5);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("close, 'why' and the ad buttons are thumb-sized (44px)", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    for (const sel of [".ad-x", ".ad-i", ".ad-cta"]) {
      const b = await page.locator(`#ads ${sel}`).first().boundingBox();
      expect(Math.min(b.width, b.height), sel).toBeGreaterThanOrEqual(44);
    }
  });

  test("tapping an ad's button tells the joke and the rickroll keeps playing", async ({ page }) => {
    await serveAds(page, [ad()]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    await first.getByRole("button", { name: "Do it" }).tap();
    await expect(first.locator(".ad-punch")).toHaveText("Got you.");
    expect(await page.locator("#rick").evaluate((v) => !v.paused)).toBe(true);
  });
});

test("reduced motion: ads appear without animating", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(AD_APIS, (r) => r.abort());
  await page.goto("/");
  await ready(page);
  await expect(page.locator("#ads .ad").first()).toHaveCSS("animation-name", "none");
});
