// The parody ad wall on the homepage (js/ads.js + assets/ads.json): funny, random, clearly fake, never a scam.
const { test, expect } = require("@playwright/test");
const path = require("path");
const AxeBuilder = require("@axe-core/playwright").default;
const ADS = require("../assets/ads.json");
const { AD_APIS, COUNTER, WIX_VIDEO, TINY, PHONE, fakeYouTube } = require("./helpers");

const PIXEL = path.join(__dirname, "fixtures", "pixel.png");
const RICK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const WIX = "https://phamtheminh2409.wixsite.com/mysite";
// wikiepeidia's own places: the only links an ad may have besides the rickroll (js/ads.js GO)
const OWN = [WIX, "https://phamtheminh2409.wixsite.com/website", "https://dtichoai.wixsite.com/windowsxp", "https://dtichoai.wixsite.com/roblox", "https://phamtheminh2409.wixsite.com/wikiepeidiashop",
  "https://scratch.mit.edu/users/phamtheminh/", "https://www.roblox.com/users/186311650/profile", "https://wikiepeidia.github.io/wikiepeidia/",
  ...["wikiepeidia", "chuchoagaran", "ptm2409temp", "PROJECT_ACCOUNTS", "chinhang868"].map((c) => `https://www.youtube.com/@${c}`),
  ...["A-yt1UTzRFM", "e4S8x04DYkg", "uGXnbzjt1yE", "x83fFtAHtUk", "K-t_3nd1WNQ", "Nqevme5sKzY", "FEdH8OJEzDo"].map((id) => `https://www.youtube.com/watch?v=${id}`)];
const STYLES = ["saas", "infomercial", "luxury", "y2k", "corporate", "retro", "pastel"];
const KINDS = ["cat", "catsays", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "memegen", "status", "thumb", "any"];
const BASE_SLOTS = 13;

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

  test(`at least ${BASE_SLOTS} different ads (more on wider screens), each tagged "Ad" (and a parody for screen readers) with 'why' and close buttons`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await ready(page);
    const ads = page.locator("#ads .ad");
    const count = await ads.count();
    expect(count).toBeGreaterThanOrEqual(BASE_SLOTS);
    const ids = await ads.evaluateAll((els) => els.map((e) => e.dataset.id));
    expect(new Set(ids).size).toBe(count);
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
    for (const go of ["wix", "website", "xp", "robloxsite", "shop", "scratch", "roblox", "rank", "wikiepeidia", "chuchoagaran", "ptm2409temp", "PROJECT_ACCOUNTS", "chinhang868", "e4S8x04DYkg", "uGXnbzjt1yE", "x83fFtAHtUk", "A-yt1UTzRFM", "Nqevme5sKzY", "FEdH8OJEzDo"])
      expect(ADS.some((a) => a.go === go), go).toBe(true);
  });

  test("uncle's account (@chinhang868) and 2018 Roblox ads link to YouTube in a new tab and tell the joke", async ({ page, context }) => {
    await context.route(/youtube\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<title>uncle</title>" }));
    const uncleAds = ADS.filter((a) => ["chinhang868", "Nqevme5sKzY", "FEdH8OJEzDo"].includes(a.go));
    expect(uncleAds.length).toBeGreaterThanOrEqual(3);
    await serveAds(page, [uncleAds[0]]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    const [tab] = await Promise.all([context.waitForEvent("page"), first.locator(".ad-cta").click()]);
    await expect(tab).toHaveURL("https://www.youtube.com/@chinhang868");
    await expect(first.locator(".ad-punch")).toHaveText(uncleAds[0].punch);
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

  test("the README rank ads open the rank page in a new tab, and still tell the joke", async ({ page, context }) => {
    await context.route("https://wikiepeidia.github.io/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>rank</title>" }));
    const rankAds = ADS.filter((a) => a.go === "rank");
    expect(rankAds.length).toBeGreaterThanOrEqual(3);
    await serveAds(page, [rankAds[0]]);
    await page.goto("/");
    await ready(page);
    const first = page.locator("#ads .ad").first();
    const [tab] = await Promise.all([context.waitForEvent("page"), first.locator("a.ad-cta").click()]);
    await expect(tab).toHaveURL("https://wikiepeidia.github.io/wikiepeidia/");
    await expect(first.locator(".ad-punch")).toHaveText(rankAds[0].punch);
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

  test("'why this ad' opens and closes, says it's a parody, and re-rolls fresh random excuses & fake signals every time", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const pool = await page.evaluate(() => ({ why: new Set(ADS.WHY).size, signals: new Set(ADS.SIGNALS).size }));
    expect(pool.why).toBeGreaterThanOrEqual(50);
    expect(pool.signals).toBeGreaterThanOrEqual(20);

    const first = page.locator("#ads .ad").first();
    const whyBtn = first.getByRole("button", { name: "Why am I seeing this ad?" });
    await expect(whyBtn).toHaveAttribute("aria-expanded", "false");
    await whyBtn.click();
    await expect(whyBtn).toHaveAttribute("aria-expanded", "true");
    await expect(first.locator(".ad-why")).toContainText("nothing here is for sale");
    await expect(first.locator(".ad-why-reason")).toBeVisible();
    await expect(first.locator(".ad-why-meta")).toBeVisible();
    const reason1 = await first.locator(".ad-why").getAttribute("data-why");
    const sig1 = await first.locator(".ad-why").getAttribute("data-sig");

    // close and re-open: must roll a fresh excuse and fresh fake signal
    await whyBtn.click();
    await expect(first.locator(".ad-why")).toBeHidden();
    await whyBtn.click();
    await expect(first.locator(".ad-why")).toBeVisible();
    expect(await first.locator(".ad-why").getAttribute("data-why")).not.toBe(reason1);
    expect(await first.locator(".ad-why").getAttribute("data-sig")).not.toBe(sig1);

    // contrast check with the info overlay open
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .include("#ads")
      .analyze();
    expect(violations).toEqual([]);
  });

  test("closing an ad gets you a different one with randomized close messages, and keyboard focus stays put", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const closedPool = await page.evaluate(() => ADS.CLOSED);
    expect(new Set(closedPool).size).toBeGreaterThanOrEqual(25);
    const slot = page.locator(".ad-slot").first();
    const before = await slot.locator(".ad").getAttribute("data-id");
    const shown = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));
    await slot.getByRole("button", { name: "Close ad" }).focus();
    await page.keyboard.press("Enter");
    const msg1 = await slot.getByRole("status").textContent();
    expect(closedPool).toContain(msg1);
    await expect(slot).toBeFocused();
    await expect(slot.locator(".ad")).toBeVisible();
    const after = await slot.locator(".ad").getAttribute("data-id");
    expect(after).not.toBe(before);
    expect(shown).not.toContain(after); // a fresh one from the deck, not a repeat
    // closing again picks a different randomized close message (no immediate repeat)
    await slot.getByRole("button", { name: "Close ad" }).click();
    const msg2 = await slot.getByRole("status").textContent();
    expect(closedPool).toContain(msg2);
    expect(msg2).not.toBe(msg1);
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
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(BASE_SLOTS);
    await expect(page.locator("#ads .ad-h")).toHaveText(Array(count).fill("The only good one"));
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
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(BASE_SLOTS);
    await expect(page.locator("#ads .ad-img img.in")).toHaveCount(count);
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
      // layout size, not boundingBox(): while an ad slides in, that one rounds 44 to 43.9999
      const size = await page.locator(`#ads ${sel}`).first().evaluate((el) => Math.min(el.offsetWidth, el.offsetHeight));
      expect(size, sel).toBeGreaterThanOrEqual(44);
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

test.describe("full randomness overhaul & stress tests", () => {
  test("art randomness: Emoji, Kaomoji and retro emoticons all roll evenly with high variety", async ({ page }) => {
    await page.route(AD_APIS, (r) => r.abort());
    await page.goto("/");
    await ready(page);

    const stats = await page.evaluate(() => {
      const counts = { emoji: 0, kaomoji: 0, emoticon: 0 };
      const unique = { emoji: new Set(), kaomoji: new Set(), emoticon: new Set() };
      for (let i = 0; i < 600; i++) {
        const a = ADS.pickArt({ emoji: "🦆" });
        counts[a.kind]++;
        unique[a.kind].add(a.text);
      }
      return {
        counts,
        uniqueSizes: { emoji: unique.emoji.size, kaomoji: unique.kaomoji.size, emoticon: unique.emoticon.size },
        pools: { emojis: ADS.EMOJIS.length, kaomoji: ADS.KAOMOJI.length, emoticons: ADS.EMOTICONS.length },
      };
    });

    // ~1/3 each across 600 draws (generous statistical bounds so it never flakes)
    for (const k of ["emoji", "kaomoji", "emoticon"]) {
      expect(stats.counts[k], k).toBeGreaterThan(130);
      expect(stats.counts[k], k).toBeLessThan(270);
      expect(stats.uniqueSizes[k], `${k} variety`).toBeGreaterThanOrEqual(15);
    }
    // live DOM renders both main art (.ad-emoji) and persistent corner sticker (.ad-flair) with aria-hidden
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(BASE_SLOTS);
    await expect(page.locator("#ads .ad-emoji[data-art]")).toHaveCount(count);
    await expect(page.locator("#ads .ad-flair[data-art]")).toHaveCount(count);
    for (const el of await page.locator("#ads .ad-emoji, #ads .ad-flair").all()) {
      await expect(el).toHaveAttribute("aria-hidden", "true");
      await expect(el).toHaveAttribute("data-art", /^(emoji|kaomoji|emoticon)$/);
      expect((await el.textContent()).trim().length).toBeGreaterThan(0);
    }
  });

  test("image chaos: a duck ad rolls across every image source (dog, cat, meme, memegen, HTTP status, video thumb, etc.)", async ({ page }) => {
    await fakeApis(page);
    await serveAds(page, [ad({ id: 999, img: "duck", headline: "Just a duck ad" })]);
    await page.goto("/");
    await ready(page);

    // statistical proof across 300 draws for the exact same duck ad
    const report = await page.evaluate(async () => {
      const counts = {};
      const urls = new Set();
      for (let i = 0; i < 300; i++) {
        const res = await ADS.randomImage(600, 300, { id: 999, img: "duck", emoji: "🦆" });
        counts[res.kind] = (counts[res.kind] || 0) + 1;
        urls.add(res.src);
        if (!/^https:\/\//.test(res.src) || !res.alt) throw new Error(`bad image result: ${JSON.stringify(res)}`);
      }
      return { counts, uniqueUrls: urls.size, allKinds: ADS.CHAOS };
    });

    for (const kind of report.allKinds) {
      expect(report.counts[kind], `duck ad should roll ${kind}`).toBeGreaterThan(0);
    }
    expect(report.counts.dog).toBeGreaterThan(0);
    expect(report.counts.meme + report.counts.devmeme + report.counts.robloxmeme).toBeGreaterThan(0);
    expect(report.counts.memegen).toBeGreaterThan(0);
    expect(report.uniqueUrls).toBeGreaterThan(40);

    // live wall: scrolling copies of the same duck ad loads multiple distinct image sources + keeps flair stickers visible
    await scrollAll(page);
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(BASE_SLOTS);
    await expect(page.locator("#ads .ad-img img.in")).toHaveCount(count);
    const liveKinds = new Set(await page.locator("#ads .ad-img img").evaluateAll((els) => els.map((e) => e.dataset.kind)));
    expect(liveKinds.size).toBeGreaterThanOrEqual(4);
    for (const f of await page.locator("#ads .ad-flair").all()) await expect(f).toBeVisible();
  });

  test("visual theme randomness: a single saas ad rolls across multiple styles across the wall", async ({ page }) => {
    await page.route(AD_APIS, (r) => r.abort());
    await serveAds(page, [ad({ style: "saas" })]);
    const seenStyles = new Set();
    for (let run = 0; run < 3; run++) {
      await page.goto("/");
      await ready(page);
      const classes = await page.locator("#ads .ad").evaluateAll((els) =>
        els.map((e) => [...e.classList].find((c) => c.startsWith("s-")))
      );
      classes.forEach((c) => seenStyles.add(c));
    }
    expect(seenStyles.size).toBeGreaterThanOrEqual(5);
  });

  test("longest kaomoji across all 4 sizes & 7 styles on a 320px phone: zero overflow and WCAG 2.2 AA passes", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route(AD_APIS, (r) => r.abort());
    await page.goto("/");
    await ready(page);

    // stress-inject the longest kaomoji into every ad and cycle all 7 styles
    await page.evaluate(() => {
      const styles = ["saas", "infomercial", "luxury", "y2k", "corporate", "retro", "pastel"];
      document.querySelectorAll("#ads .ad").forEach((ad, i) => {
        ad.className = ad.className.replace(/\bs-\w+/g, `s-${styles[i % styles.length]}`);
        const main = ad.querySelector(".ad-emoji");
        const flair = ad.querySelector(".ad-flair");
        main.className = "ad-emoji art-kaomoji";
        main.textContent = "(ノಠ益ಠ)ノ彡┻━┻";
        flair.className = "ad-flair art-kaomoji";
        flair.textContent = "(ノಠ益ಠ)ノ彡┻━┻";
      });
    });

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    for (const a of await page.locator("#ads .ad").all()) {
      const b = await a.boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(320.5);
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .exclude("iframe")
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });

  test("deck-wrap chaos stress: closing the same slot 6 times on a tiny 3-ad deck never repeats immediately or throws", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, (r) => r.abort());
    await serveAds(page, [
      ad({ id: 1, headline: "Alpha" }),
      ad({ id: 2, headline: "Beta" }),
      ad({ id: 3, headline: "Gamma" }),
    ]);
    await page.goto("/");
    await ready(page);

    const slot = page.locator(".ad-slot").first();
    for (let i = 0; i < 6; i++) {
      const before = await slot.locator(".ad").getAttribute("data-id");
      await slot.locator(".ad-x").click();
      await expect(slot.locator(".ad")).toHaveCount(1, { timeout: 3000 });
      const after = await slot.locator(".ad").getAttribute("data-id");
      expect(after, `close #${i + 1}`).not.toBe(before);
    }
    expect(errors).toEqual([]);
  });
});

test.describe("fluid zoom & viewport-width ad wall", () => {
  test("planExtras fills blank width cleanly across phone, desktop, ultrawide and zoomed-out widths (and respects cap)", async ({ page }) => {
    await page.route(AD_APIS, (r) => r.abort());
    await page.goto("/");
    await ready(page);

    const plan = await page.evaluate(() => ({
      phone: ADS.planExtras(["mobile", "mobile"], 380),
      tablet: ADS.planExtras(["square", "square", "square"], 736),
      hdMobile: ADS.planExtras(["mobile", "mobile"], 1888),
      hdLead: ADS.planExtras(["leaderboard"], 1888),
      hdTower: ADS.planExtras(["square", "skyscraper", "square"], 1888),
      zoom50: ADS.planExtras(["mobile", "mobile"], 3808),
      extreme: ADS.planExtras(["skyscraper", "square", "skyscraper"], 50000),
    }));

    expect(plan.phone).toEqual([]);
    expect(plan.tablet).toEqual([]);
    expect(plan.hdMobile).toEqual(["mobile", "mobile", "mobile"]); // 2 base + 3 extra = 5 across 1920px
    expect(plan.hdLead).toEqual(["leaderboard", "mobile"]); // 728 + 728 + 320 + gaps = 1824px
    expect(plan.hdTower.length).toBeGreaterThanOrEqual(3); // fills blank space alternating square/skyscraper
    expect(plan.zoom50.length).toBeGreaterThan(plan.hdMobile.length); // zoomed-out spawns even more ads
    expect(plan.extreme.length).toBeLessThanOrEqual(16); // safety cap prevents runaway DOM on extreme zoom
  });

  test("widening / zooming out automatically spawns more unique ads to fill blank space with zero orphan wraps", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, (r) => r.abort());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await ready(page);

    const countAt = async (width) => {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(250); // past 80ms resize debounce
      await expect(page.locator("#ads .ad-slot[data-leaving]")).toHaveCount(0);
      return page.locator("#ads .ad-slot").count();
    };

    const c1280 = await page.locator("#ads .ad-slot").count();
    expect(c1280).toBeGreaterThan(BASE_SLOTS); // already fills blank gutters on 1280px desktop

    const c1920 = await countAt(1920);
    expect(c1920).toBeGreaterThan(c1280);
    expect(c1920).toBeGreaterThanOrEqual(28);

    // every row at 1920px should stay on one crisp horizontal line (all slots in each row share the same top y)
    const rowLineCounts = await page.locator("#ads .ad-row").evaluateAll((rows) =>
      rows.map((row) => new Set([...row.querySelectorAll(".ad-slot")].map((s) => Math.round(s.getBoundingClientRect().top))).size)
    );
    expect(rowLineCounts).toEqual(Array(rowLineCounts.length).fill(1));

    const c2560 = await countAt(2560); // ~75% zoom on 1920px
    expect(c2560).toBeGreaterThan(c1920);

    const c3840 = await countAt(3840); // ~50% zoom on 1920px
    expect(c3840).toBeGreaterThan(c2560);

    // all rendered ads remain unique (shuffled from the 147-ad deck) and never trigger the adblock notice
    const ids = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));
    expect(new Set(ids).size).toBe(c3840);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("shrinking / zooming in smoothly retracts extra ads down to 13 base slots without ghosts, overflow, or false adblock notice", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, (r) => r.abort());
    await page.setViewportSize({ width: 2560, height: 900 });
    await page.goto("/");
    await ready(page);

    const wideCount = await page.locator("#ads .ad-slot").count();
    expect(wideCount).toBeGreaterThanOrEqual(38);

    // step down smoothly to 1440px -> 1024px -> 412px phone
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(450); // allow 80ms debounce + 200ms exit animation
    const c1440 = await page.locator("#ads .ad-slot").count();
    expect(c1440).toBeLessThan(wideCount);
    expect(c1440).toBeGreaterThan(BASE_SLOTS);
    await expect(page.locator("#ads .ad-slot[data-leaving]")).toHaveCount(0);

    await page.setViewportSize({ width: 412, height: 915 });
    await page.waitForTimeout(450);
    await expect(page.locator("#ads .ad-slot")).toHaveCount(BASE_SLOTS);
    await expect(page.locator("#ads .ad-slot[data-extra]")).toHaveCount(0);
    await expect(page.locator("#ads .ad-slot[data-leaving]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("rapid resize/zoom chaos stress: slamming viewport widths back and forth leaves zero ghosts, zero errors, and exact layout", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, (r) => r.abort());
    await page.goto("/");
    await ready(page);

    for (const width of [2560, 412, 1920, 768, 3200, 320, 1600, 900, 2200, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(45); // faster than debounce & animation to stress interruption
    }
    await page.waitForTimeout(550); // let final debounce + animations settle

    await expect(page.locator("#ads .ad-slot[data-leaving]")).toHaveCount(0);
    const active = await page.locator("#ads .ad-slot").count();
    expect(active).toBeGreaterThan(BASE_SLOTS);
    await expect(page.locator("#ads .ad")).toHaveCount(active);
    expect(await page.locator("#ads").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    for (const a of await page.locator("#ads .ad").all()) {
      const b = await a.boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(1280.5);
    }
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("extra ads are fully interactive (CTA, why, close) and closing one right before shrinking causes zero errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, (r) => r.abort());
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/");
    await ready(page);

    const extra = page.locator("#ads .ad-slot[data-extra]").first();
    await expect(extra).toBeVisible();
    await extra.locator(".ad-i").click();
    await expect(extra.locator(".ad-why")).toBeVisible();
    await extra.locator(".ad-i").click();
    await expect(extra.locator(".ad-why")).toBeHidden();

    // close an extra ad, then immediately shrink to phone width mid-countdown (900ms)
    await extra.locator(".ad-x").click();
    await expect(extra.locator(".ad-gone")).toBeVisible();
    await page.setViewportSize({ width: 412, height: 915 });
    await page.waitForTimeout(1100); // past both exit animation and the 900ms replacement timer

    await expect(page.locator("#ads .ad-slot")).toHaveCount(BASE_SLOTS);
    await expect(page.locator("#ads .ad-slot[data-extra]")).toHaveCount(0);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("reduced motion: widening and shrinking still adapts slot count without running WAAPI entrance/exit motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route(AD_APIS, (r) => r.abort());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await ready(page);

    const c1280 = await page.locator("#ads .ad-slot").count();
    await page.setViewportSize({ width: 2200, height: 900 });
    await page.waitForTimeout(200);
    const c2200 = await page.locator("#ads .ad-slot").count();
    expect(c2200).toBeGreaterThan(c1280);
    const anims = await page.evaluate(() => [...document.querySelectorAll("#ads .ad-slot, #ads .ad")].flatMap((el) => el.getAnimations()).length);
    expect(anims).toBe(0);

    await page.setViewportSize({ width: 412, height: 915 });
    await page.waitForTimeout(200);
    await expect(page.locator("#ads .ad-slot")).toHaveCount(BASE_SLOTS);
    await expect(page.locator("#ads .ad-slot[data-leaving]")).toHaveCount(0);
  });
});
