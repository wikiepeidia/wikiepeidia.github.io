// Adblock & advertising stress tests: EasyList / uBlock Origin / AdGuard network filters, noop surrogates,
// cosmetic hiding, :remove() scriptlets, privacy guarantees, long-scroll preservation, rapid-close stress, all 5 languages, a11y & phones.
const { test, expect } = require("@playwright/test");
const {
  AD_APIS, YT_ANY, PHONE, isLocal, setupHome, speak, loadDictionaries, watchErrors, checkA11y,
} = require("../helpers");

const DICT = loadDictionaries(["home"]);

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

// Measure vertical positions of the four visible scroll-joke notes (either inside #ads or inside #scroll-trail).
const measureScrollNotes = (page) => page.evaluate(() => {
  const trail = document.getElementById("scroll-trail");
  const list = trail && !trail.hidden
    ? [...trail.querySelectorAll(".trail-note")]
    : [...document.querySelectorAll("#ads .note")];
  const tops = list.map((el) => Math.round(el.getBoundingClientRect().top + scrollY));
  return {
    count: list.length,
    texts: list.map((el) => el.textContent.trim()),
    gaps: tops.slice(1).map((y, i) => y - tops[i]),
    span: tops.length >= 2 ? tops[tops.length - 1] - tops[0] : 0,
    farHeight: Math.round(document.querySelector(".far").getBoundingClientRect().height),
  };
});

test.beforeEach(async ({ page }) => {
  await setupHome(page);
});

test.describe("no false positives when ads work", () => {
  test("normal load (even with external image APIs blocked) keeps the notice and fallback trail hidden", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const count = await page.locator("#ads .ad-slot").count();
    expect(count).toBeGreaterThanOrEqual(13);
    await expect(page.locator("#ads .ad")).toHaveCount(count);
    await page.waitForTimeout(900); // past entrance animations and 800ms re-check
    await expect(page.locator("#pro-note")).toBeHidden();
    await expect(page.locator("#scroll-trail")).toBeHidden();
  });

  test("slowly arriving ads.css, ads.js and ads.json do not trigger a false adblock notice", async ({ page }) => {
    await page.route(/\/(css\/ads\.css|js\/ads\.js|assets\/ads\.json)$/, async (r) => {
      await new Promise((done) => setTimeout(done, 400));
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
      await page.waitForTimeout(400);
      await expect(page.locator("#pro-note")).toBeHidden();
    });
  }

  test("hiding only the top Wix banner while meme ads stay visible does not trigger the notice", async ({ page }) => {
    await injectCosmeticAtStart(page, ".wix-ad { display: none !important; }");
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.waitForTimeout(400);
    await expect(page.locator("#pro-note")).toBeHidden();
  });
});

test.describe("network-level adblockers", () => {
  test("blocking js/ads.js shows the notice, cleans empty slots, and makes zero third-party probe requests", async ({ page }) => {
    const errors = watchErrors(page);
    const outside = [];
    page.on("request", (r) => {
      const host = new URL(r.url()).hostname;
      if (!isLocal(r.url()) && !/youtube\.com|wix\.com|wixstatic\.com|static\.parastorage\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|abacus\.jasoncameron\.dev/.test(host)) {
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
    const errors = watchErrors(page);
    await page.route("**/css/ads.css", (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#ads .ad")).toHaveCount(0);
    // notice styles live in neutral css/home.css, so it remains styled even without css/ads.css
    const pad = await page.locator("#pro-note").evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
    expect(pad).toBeGreaterThanOrEqual(20);
    expect(errors).toEqual([]);
  });

  test("blocking js/ads-core.js shows the notice cleanly with zero JS errors", async ({ page }) => {
    const errors = watchErrors(page);
    await page.route("**/js/ads-core.js", (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator(".ad-slot")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("blocking js/ads.js reveals the notice immediately even while another defer script is stalled", async ({ page }) => {
    const errors = watchErrors(page);
    let releaseVisits;
    const holdVisits = new Promise((r) => (releaseVisits = r));
    await page.route("**/js/ads.js", (r) => r.abort("blockedbyclient"));
    await page.route("**/js/visits.js", async (r) => {
      await holdVisits;
      await r.continue().catch(() => {});
    });
    try {
      await page.goto("/", { waitUntil: "commit" });
      // #pro-note must appear BEFORE DOMContentLoaded (which is still blocked on stalled defer js/visits.js)
      await expect(page.locator("#pro-note")).toBeVisible({ timeout: 5_000 });
      await expect(page.locator(".ad-slot")).toHaveCount(0);
    } finally {
      releaseVisits();
    }
    expect(errors).toEqual([]);
  });

  test("blocking assets/ads.json shows the notice", async ({ page }) => {
    const errors = watchErrors(page);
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
      const errors = watchErrors(page);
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
    await page.addStyleTag({ content: ".ad-slot { display: none !important; }" });
    await expect(page.locator("#pro-note")).toBeVisible({ timeout: 2000 });
  });

  test("uBlock procedural ###ads:remove() is caught cleanly without errors", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.evaluate(() => document.getElementById("ads")?.remove());
    await expect(page.locator("#pro-note")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("aggressive MutationObserver adblocker stripping .ad-slot at parse time is caught cleanly", async ({ page }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => {
      const strip = () => document.querySelectorAll(".ad, .ad-slot").forEach((el) => el.remove());
      new MutationObserver(strip).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/");
    await expect(page.locator(".ad-slot")).toHaveCount(0);
    await expect(page.locator("#pro-note")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("partial parse-time :remove() stripping only leaderboard slots is caught cleanly", async ({ page }) => {
    const errors = watchErrors(page);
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
    const errors = watchErrors(page);
    await page.route(AD_APIS, async (r) => {
      await new Promise((done) => setTimeout(done, 200));
      await r.fulfill({ json: { message: "https://images.dog.ceo/breeds/test.jpg" } }).catch(() => {});
    });
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.locator("#ads .ad").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(50);
    await page.evaluate(() => document.querySelectorAll(".ad").forEach((el) => el.remove()));
    await expect(page.locator("#pro-note")).toBeVisible();
    await page.waitForTimeout(250);
    expect(errors).toEqual([]);
  });

  test("nuclear combo: EasyList + EasyPrivacy + Annoyances network + cosmetic rules all active at once", async ({ page }) => {
    const errors = watchErrors(page);
    await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
    await page.route(YT_ANY, (r) => r.abort("blockedbyclient"));
    await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#pro-note h2")).toHaveText("Only pros can see the memes");
    const real = page.getByRole("link", { name: "View my real profile" });
    await real.click();
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    expect(errors).toEqual([]);
  });
});

test.describe("long scroll preserved under adblock", () => {
  test("desktop: network block, cosmetic .ad-slot block, and nuclear ###ads block all keep full ad-wall scroll distance between the four notes", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // measure baseline distance when ads are rendered normally
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const withAds = await measureScrollNotes(page);
    expect(withAds.count).toBe(4);
    expect(withAds.span).toBeGreaterThan(1800);

    // 1. Network block (ads.js + ads.css + ads.json blocked)
    await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    const netBlocked = await measureScrollNotes(page);
    expect(netBlocked.count).toBe(4);
    expect(netBlocked.texts).toEqual(withAds.texts);
    expect(netBlocked.span).toBeGreaterThanOrEqual(2100);
    for (const g of netBlocked.gaps) expect(g).toBeGreaterThanOrEqual(550);
    expect(netBlocked.farHeight).toBeGreaterThanOrEqual(withAds.farHeight * 0.8);

    // 2. Late cosmetic ###ads hiding after network block triggers fallback #scroll-trail cleanly
    await page.addStyleTag({ content: EASYLIST_COSMETIC });
    await expect(page.locator("#scroll-trail")).toBeVisible();
    const cosmeticBlocked = await measureScrollNotes(page);
    expect(cosmeticBlocked.count).toBe(4);
    expect(cosmeticBlocked.texts).toEqual(withAds.texts);
    expect(cosmeticBlocked.span).toBeGreaterThanOrEqual(2100);
    for (const g of cosmeticBlocked.gaps) expect(g).toBeGreaterThanOrEqual(550);
  });

  test("desktop: partial cosmetic filter (leaderboard-only) keeps unaffected ads visible AND preserves full scroll distance", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await injectCosmeticAtStart(page, ".ad-leaderboard { display: none !important; }");
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#scroll-trail")).toBeHidden();
    // unaffected square, mobile, and skyscraper ads must remain visible and interactive
    await expect(page.locator("#ads .ad-square").first()).toBeVisible();
    await expect(page.locator("#ads .ad-mobile").first()).toBeVisible();
    await expect(page.locator("#ads .ad-skyscraper").first()).toBeVisible();
    const info = await measureScrollNotes(page);
    expect(info.count).toBe(4);
    expect(info.span).toBeGreaterThanOrEqual(2000);
    for (const g of info.gaps) expect(g).toBeGreaterThanOrEqual(500);
  });

  test("desktop: partial opacity filter makes invisible ads inert in mixed rows (skipped by Tab) and restores focus if unhidden", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    // inject an opacity filter hiding only skyscraper cards in mixed [square, skyscraper, square] rows
    await page.evaluate(() => {
      const s = document.createElement("style");
      s.id = "test-sky-opacity";
      s.textContent = ".ad-skyscraper { opacity: 0 !important; }";
      document.head.append(s);
    });
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#scroll-trail")).toBeHidden();

    // mixed row 2 has [square, skyscraper, square]: skyscraper slot becomes inert, squares stay active
    const mixedRow = page.locator("#ads .ad-row").nth(1);
    const leftSquare = mixedRow.locator('.ad-slot[data-size="square"]').first();
    const midSky = mixedRow.locator('.ad-slot[data-size="skyscraper"]').first();
    const rightSquare = mixedRow.locator('.ad-slot[data-size="square"]').nth(1);

    await expect(midSky).toHaveJSProperty("inert", true);
    await expect(leftSquare).toHaveJSProperty("inert", false);
    await expect(rightSquare).toHaveJSProperty("inert", false);

    // Tabbing past the left square's CTA must jump straight to the right square's controls, skipping the invisible skyscraper
    await leftSquare.locator(".ad-cta").focus();
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      const slot = el?.closest(".ad-slot");
      return { size: slot?.dataset.size || null, cls: el?.className || "" };
    });
    expect(focused.size).toBe("square");
    expect(focused.cls).toContain("ad-i");

    // Removing the opacity filter restores interactivity and keyboard focusability on the skyscraper
    await page.evaluate(() => document.getElementById("test-sky-opacity")?.remove());
    await expect(midSky).toHaveJSProperty("inert", false);
    await leftSquare.locator(".ad-cta").focus();
    await page.keyboard.press("Tab");
    const restored = await page.evaluate(() => {
      const el = document.activeElement;
      const slot = el?.closest(".ad-slot");
      return { size: slot?.dataset.size || null, cls: el?.className || "" };
    });
    expect(restored.size).toBe("skyscraper");
    expect(restored.cls).toContain("ad-i");
  });

  test("desktop: nuclear ###ads:remove() shows localized fallback trail at full scroll length", async ({ page }) => {
    await speak(page, ["vi"]);
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await page.evaluate(() => document.getElementById("ads")?.remove());
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#scroll-trail")).toBeVisible();
    const info = await measureScrollNotes(page);
    expect(info.texts).toEqual([DICT.vi["home.note1"], DICT.vi["home.note2"], DICT.vi["home.note3"], DICT.vi["home.note4"]]);
    expect(info.span).toBeGreaterThanOrEqual(2100);
    for (const g of info.gaps) expect(g).toBeGreaterThanOrEqual(550);
  });

  test("phone: nuclear adblock keeps the long vertical mobile scroll without sideways overflow", async ({ page }) => {
    await page.setViewportSize(PHONE.viewport);
    await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
    await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
    await page.goto("/");
    await expect(page.locator("#pro-note")).toBeVisible();
    await expect(page.locator("#scroll-trail")).toBeVisible();
    const info = await measureScrollNotes(page);
    expect(info.count).toBe(4);
    expect(info.span).toBeGreaterThanOrEqual(3000);
    for (const g of info.gaps) expect(g).toBeGreaterThanOrEqual(1000);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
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
    test(`${lang}: shows translated notice and scroll trail when network + cosmetic adblock is active`, async ({ page }) => {
      await speak(page, [lang]);
      await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
      await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
      await page.goto("/");
      await expect(page.locator("#pro-note")).toBeVisible();
      await expect(page.locator("#pro-note h2")).toHaveText(copy.title);
      await expect(page.locator("#pro-note p").nth(1)).toHaveText(copy.body);
      await expect(page.locator("#pro-note .pro-tip")).toHaveText(copy.tip);
      await expect(page.locator("#scroll-trail .trail-note")).toHaveCount(4);
      expect(await page.evaluate(() => [...I18N.missing])).toEqual([]);
    });
  }
});

test.describe("accessibility, themes, reduced motion and phone layout under adblock", () => {
  for (const [device, use] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["phone", PHONE]]) {
    for (const colorScheme of ["light", "dark"]) {
      test(`${device}, ${colorScheme} theme: WCAG 2.2 AA passes with adblock notice and scroll trail shown`, async ({ page }) => {
        await page.setViewportSize(use.viewport);
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.route(/\/(js\/ads\.js|css\/ads\.css|assets\/ads(\.\w+)?\.json)$/, (r) => r.abort("blockedbyclient"));
        await injectCosmeticAtStart(page, EASYLIST_COSMETIC);
        await page.goto("/");
        await expect(page.locator("#pro-note")).toBeVisible();
        await expect(page.locator("#scroll-trail")).toBeVisible();
        await expect(page.locator("#pro-note")).toHaveCSS("animation-name", "none");
        expect(await checkA11y(page)).toEqual([]);
      });
    }
  }

  test("narrow phone (320px) in French (longest copy): notice and scroll trail fit cleanly with no horizontal overflow", async ({ page }) => {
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
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const slots = page.locator("#ads .ad-slot");
    const count = await slots.count();
    const beforeIds = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));

    const closed = await page.evaluate(() => {
      document.querySelectorAll("#ads .ad-x").forEach((b) => b.click());
      return document.querySelectorAll("#ads .ad-gone").length;
    });
    expect(closed).toBe(count);
    await expect(page.locator("#pro-note")).toBeHidden();

    await expect(page.locator("#ads .ad")).toHaveCount(count, { timeout: 5000 });
    const afterIds = await page.locator("#ads .ad").evaluateAll((els) => els.map((e) => e.dataset.id));
    afterIds.forEach((id, i) => expect(id, `slot ${i}`).not.toBe(beforeIds[i]));
    await page.waitForTimeout(400);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("closing an ad while its image API is slow does not crash or leak broken images", async ({ page }) => {
    const errors = watchErrors(page);
    await page.route(AD_APIS, async (r) => {
      await new Promise((done) => setTimeout(done, 350));
      await r.fulfill({ json: { message: "https://images.dog.ceo/breeds/test.jpg" } }).catch(() => {});
    });
    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    const first = page.locator("#ads .ad-slot").first();
    await first.scrollIntoViewIfNeeded();
    await first.locator(".ad-x").click();
    await page.waitForTimeout(1100);
    await expect(first.locator(".ad")).toHaveCount(1);
    await expect(page.locator("#pro-note")).toBeHidden();
    expect(errors).toEqual([]);
  });
});
