// Adblock & advertising stress tests: EasyList / uBlock Origin / AdGuard network filters, noop surrogates,
// cosmetic hiding, :remove() scriptlets, privacy guarantees, rapid-close stress, all 5 languages, dark/light a11y & phones.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const AxeBuilder = require("@axe-core/playwright").default;
const { AD_APIS, COUNTER, WIX_VIDEO, YT_ANY, TINY, PHONE, fakeYouTube } = require("./helpers");

const ROOT = path.join(__dirname, "..");
const DICT = (() => {
  const out = {};
  const I18N = { add: (all) => { for (const l in all) Object.assign((out[l] ||= {}), all[l]); }, apply() {} };
  new Function("I18N", fs.readFileSync(path.join(ROOT, "js/i18n/home.js"), "utf8"))(I18N);
  return out;
})();

const speak = (page, languages) => page.addInitScript((langs) => {
  Object.defineProperty(navigator, "languages", { get: () => langs });
  Object.defineProperty(navigator, "language", { get: () => langs[0] });
}, languages);

// Inject a cosmetic stylesheet the way uBlock Origin / AdBlock Plus / AdGuard inject EasyList rules.
const injectCosmeticAtStart = (page, css) => page.addInitScript((rules) => {
  const add = () => {
    const style = document.createElement("style");
    style.textContent = rules;
    (document.head || document.documentElement).append(style);
  };
  if (document.head || document.documentElement) add();
  else addEventListener("DOMContentLoaded", add, { once: true });
}, css);

const EASYLIST_COSMETIC = `
  #ads, .ads, .ad-slot, .ad, .ad-leaderboard, .ad-skyscraper, .ad-square, .ad-mobile, .wix-ad,
  #adblock, .adblock, .adblock-notice, .anti-adblock, .ad-notice,
  [class*="adblock"], [id*="adblock"] { display: none !important; }
`;

test.beforeEach(async ({ page }) => {
  await page.route(WIX_VIDEO, (r) => r.abort());
  await page.route(COUNTER, (r) => r.abort());
  await page.route(AD_APIS, (r) => r.abort());
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
  await fakeYouTube(page);
});

test.describe("no false positives when ads work", () => {
  test("normal load (even with external image APIs blocked) keeps the notice hidden", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(13);
    await expect(page.locator("#ads .ad")).toHaveCount(count);
    await page.waitForTimeout(900); // past entrance animations and 800ms re-check
    await expect(page.locator("#pro-note")).toBeHidden();
  });

  test("slowly arriving ads.css, ads.js and ads.json do not trigger a false adblock notice", async ({ page }) => {
    await page.route(/\/(css\/ads\.css|js\/ads\.js|assets\/ads\.json)$/, async (r) => {
      await new Promise((done) => setTimeout(done, 450));
      await r.continue();
    });
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeHidden();
    await expect(page.locator("#ads[data-ready]")).toBeAttached({ timeout: 10_000 });
    await page.waitForTimeout(900);
    await expect(page.locator("#pro-note")).toBeHidden();
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(13);
    await expect(page.locator("#ads .ad")).toHaveCount(count);
  });

  for (const [why, reply] of [["404 missing", { status: 404 }], ["invalid JSON", { body: "<html>oops" }], ["empty array", { json: [] }]]) {
    test(`server-side ads.json ${why} is not blamed on an ad blocker`, async ({ page }) => {
      await page.route("**/assets/ads.json", (r) => r.fulfill(reply));
      await page.goto("/");
      await expect(page.locator(".ad-slot")).toHaveCount(0);
      await page.waitForTimeout(500);
      await expect(page.locator("#pro-note")).toBeHidden();
    });
  }

  test("hiding only the top Wix banner while meme ads stay visible does not trigger the notice", async ({ page }) => {
    await injectCosmeticAtStart(page, ".wix-ad { display: none !important; }");
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.waitForTimeout(500);
    await expect(page.locator("#pro-note")).toBeHidden();
  });
});

test.describe("network-level adblockers", () => {
  test("blocking js/ads.js shows the notice, cleans empty slots, and makes zero third-party probe requests", async ({ page }) => {
    const errors = [];
    const outside = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      const host = new URL(r.url()).hostname;
      if (host !== "localhost" && !/youtube\.com|wix\.com|wixstatic\.com|static\.parastorage\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|abacus\.jasoncameron\.dev/.test(host)) {
        outside.push(r.url());
      }
    });
    await page.route("**/js/ads.js", (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#pro-note h2")).toHaveText("Only pros can see the memes");
    await expect(page.locator("#pro-note")).toContainText(/privacy/i);
    await expect(page.locator(".ad-slot")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "View my real profile" })).toBeVisible();
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("blocking css/ads.css shows the notice and never leaves unstyled broken ad cards", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/css/ads.css", (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#ads .ad")).toHaveCount(0);
    // notice styles live in index.html, so it remains styled even without css/ads.css
    const pad = await page.locator("#pro-note").evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
    expect(pad).toBeGreaterThanOrEqual(20);
    expect(errors).toEqual([]);
  });

  test("blocking assets/ads.json shows the notice", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/assets/ads.json", (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#ads .ad")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("uBlock Origin noopjs surrogate (200 OK empty script) for js/ads.js is detected", async ({ page }) => {
    await page.route("**/js/ads.js", (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "(() => {})();" }));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#ads .ad")).toHaveCount(0);
  });

  test("uBlock Origin noopcss surrogate (200 OK empty CSS) for css/ads.css is detected", async ({ page }) => {
    await page.route("**/css/ads.css", (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#ads .ad")).toHaveCount(0);
  });

  for (const [name, body] of [["noopjson ({})", "{}"], ["nooptext (empty)", ""]]) {
    test(`uBlock Origin ${name} surrogate for assets/ads.json is detected`, async ({ page }) => {
      await page.route("**/assets/ads.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body }));
      await page.goto("/");
      await expect(page.locator("#pro-note")).toBeVisible();
      await expect(page.locator("#ads .ad")).toHaveCount(0);
    });
  }
});

test.describe("cosmetic filters and :remove() scriptlets", () => {
  for (const [name, css] of [
    ["###ads / ##.ads (display: none)", "#ads, .ads { display: none !important; }"],
    ["##.ad-slot (display: none)", ".ad-slot { display: none !important; }"],
    ["##.ad (display: none)", ".ad { display: none !important; }"],
    ["partial EasyList size rules (leaderboard + skyscraper)", ".ad-leaderboard, .ad-skyscraper { display: none !important; }"],
    ["visibility: hidden on .ad", ".ad { visibility: hidden !important; }"],
    ["0-height collapse on .ad-slot", ".ad-slot { height: 0 !important; min-height: 0 !important; overflow: hidden !important; }"],
    ["opacity: 0 on .ad", ".ad { opacity: 0 !important; }"],
    ["content-visibility: hidden on #ads", "#ads { content-visibility: hidden !important; }"],
  ]) {
    test(`cosmetic filter at document_start: ${name}`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await injectCosmeticAtStart(page, css);
      await page.goto("/");
      await expect(page.locator("#pro-note")).toBeVisible({ timeout: 3000 });
      expect(errors).toEqual([]);
    });
  }

  test("late cosmetic filter injected after ads already rendered is still caught", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await expect(page.locator("#pro-note")).toBeHidden();
    // simulate an extension injecting cosmetic CSS at document_idle
    await page.addStyleTag({ content: ".ad-slot { display: none !important; }" });
    await expect(page.locator("#pro-note")).toBeVisible({ timeout: 2000 });
  });

  test("uBlock procedural ###ads:remove() is caught cleanly without errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.evaluate(() => document.getElementById("ads")?.remove());
    await expect(page.locator("#pro-note")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("aggressive MutationObserver adblocker stripping .ad-slot at parse time is caught cleanly", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const strip = () => document.querySelectorAll(".ad, .ad-slot").forEach((el) => el.remove());
      new MutationObserver(strip).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/");
    await expect(page.locator(".ad-slot")).toHaveCount(0);
    await expect(page.locator("#pro-note")).toBeVisible();
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test("partial parse-time :remove() stripping only leaderboard slots is caught cleanly", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const strip = () => document.querySelectorAll('.ad-slot[data-size="leaderboard"]').forEach((el) => el.remove());
      new MutationObserver(strip).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/");
    await expect(page.locator('.ad-slot[data-size="leaderboard"]')).toHaveCount(0);
    await expect(page.locator("#pro-note")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("adblocker stripping .ad cards mid-scroll while image API requests are in flight causes zero errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, async (r) => {
      await new Promise((done) => setTimeout(done, 250));
      await r.fulfill({ json: { message: "https://images.dog.ceo/breeds/test.jpg" } }).catch(() => {});
    });
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.locator("#ads .ad").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(50); // image requests now in flight
    await page.evaluate(() => document.querySelectorAll(".ad").forEach((el) => el.remove()));
    await expect(page.locator("#pro-note")).toBeVisible();
    await page.waitForTimeout(350); // let in-flight responses settle against detached nodes
    expect(errors).toEqual([]);
  });

  test("nuclear combo: EasyList + EasyPrivacy + Annoyances network + cosmetic rules all active at once", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#pro-note h2")).toHaveText("Only pros can see the memes");
    // the real site still works: rickroll plays and the real-profile button reaches rickCAPTCHA
    const real = page.getByRole("link", { name: "View my real profile" });
    await real.click();
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    expect(errors).toEqual([]);
  });
});

test.describe("all five languages under adblock", () => {
  const expected = {
    en: {
      title: "Only pros can see the memes",
      body: "Your ad blocker caught our parody meme ads — respect, we value your privacy too. There are no real ads or trackers here, just memes.",
      tip: "Want to see the memes? Press Ctrl+Shift+N, allow this site, or go download some meme browser. Or keep your shield up — the real profile is still right below.",
    },
    vi: { title: DICT.vi["home.pro.title"], body: DICT.vi["home.pro.body"], tip: DICT.vi["home.pro.tip"] },
    fr: { title: DICT.fr["home.pro.title"], body: DICT.fr["home.pro.body"], tip: DICT.fr["home.pro.tip"] },
    zh: { title: DICT.zh["home.pro.title"], body: DICT.zh["home.pro.body"], tip: DICT.zh["home.pro.tip"] },
    pt: { title: DICT.pt["home.pro.title"], body: DICT.pt["home.pro.body"], tip: DICT.pt["home.pro.tip"] },
  };

  for (const [lang, copy] of Object.entries(expected)) {
    test(`${lang}: shows translated notice when network + cosmetic adblock is active`, async ({ page }) => {
      await speak(page, [lang]);
      await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
      await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
      await page.goto("/");
      await expect(page.locator("#pro-note")).toBeVisible();
      await expect(page.locator("#pro-note h2")).toHaveText(copy.title);
      await expect(page.locator("#pro-note p").nth(1)).toHaveText(copy.body);
      await expect(page.locator("#pro-note .pro-tip")).toHaveText(copy.tip);
      expect(await page.evaluate(() => [...I18N.missing])).toEqual([]);
    });
  }
});

test.describe("accessibility, themes, reduced motion and phone layout under adblock", () => {
  for (const [device, use] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["phone", PHONE]]) {
    for (const colorScheme of ["light", "dark"]) {
      test(`${device}, ${colorScheme} theme: WCAG 2.2 AA passes with adblock notice shown`, async ({ page }) => {
        await page.setViewportSize(use.viewport);
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
        await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
        await page.goto("/");
        await expect(page.locator("#pro-note")).toBeVisible();
        await expect(page.locator("#pro-note")).toHaveCSS("animation-name", "none");
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .exclude("iframe")
          .analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
      });
    }
  }

  test("narrow phone (320px) in French (longest copy): notice fits cleanly with no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await speak(page, ["fr"]);
    await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
    await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
    await page.goto("/");
    const note = page.locator("#pro-note");
    await expect(note).toBeVisible();
    const box = await note.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
});

test.describe("ad wall stress tests", () => {
  test("rapidly closing every ad slot on the page recovers cleanly with zero errors and no false adblock notice", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const slots = page.locator("#ads .ad-slot");
    const count = await slots.count();
    const beforeIds = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));

    // close every slot and count in one step: a slot refills after 0.9 s, so on a busy machine separate clicks
    // would let the first slots refill before the last one is closed
    const closed = await page.evaluate(() => {
      document.querySelectorAll("#ads .ad-x").forEach((b) => b.click());
      return document.querySelectorAll("#ads .ad-gone").length;
    });
    expect(closed).toBe(count);
    await expect(page.locator("#pro-note")).toBeHidden();

    // every single slot refills with a new ad (none repeating the one just closed in that slot)
    await expect(page.locator("#ads .ad")).toHaveCount(count, { timeout: 5000 });
    const afterIds = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));
    afterIds.forEach((id, i) => expect(id, `slot ${i}`).not.toBe(beforeIds[i]));
    await page.waitForTimeout(500);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("closing an ad while its image API is slow does not crash or leak broken images", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(AD_APIS, async (r) => {
      await new Promise((done) => setTimeout(done, 400));
      await r.fulfill({ json: { message: "https://images.dog.ceo/breeds/test.jpg" } }).catch(() => {});
    });
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const first = page.locator("#ads .ad-slot").first();
    await first.scrollIntoViewIfNeeded();
    await first.locator(".ad-x").click();
    await page.waitForTimeout(1200);
    await expect(first.locator(".ad")).toHaveCount(1);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });
});
