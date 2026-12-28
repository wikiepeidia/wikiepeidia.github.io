// Translations (js/i18n.js): Auto follows navigator.languages; visitors can override site-wide from html/profile.html.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const {
  ROOT, PHONE, setupHome, speak, loadDictionaries, letIn, revealAll, checkA11y, watchErrors,
} = require("../helpers");

const LANGS = ["vi", "fr", "zh", "pt"];
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const DICT = loadDictionaries(["home", "captcha", "profile"]);
const missing = (page) => page.evaluate(() => [...I18N.missing]);

test.beforeEach(async ({ page }) => {
  await setupHome(page, { counter: 1337 });
});

test.describe("the dictionaries", () => {
  test("Vietnamese, French, Chinese and Portuguese have exactly the same keys, none empty", () => {
    const keys = (l) => Object.keys(DICT[l]).sort();
    for (const l of LANGS) {
      expect(keys(l), l).toEqual(keys("vi"));
      for (const [k, v] of Object.entries(DICT[l])) {
        expect(v, `${l} ${k}`).toBeTruthy();
        if (Array.isArray(v)) expect(v.length, `${l} ${k}`).toBe(DICT.vi[k].length);
      }
    }
  });

  test("every key the pages and scripts name is translated", () => {
    const used = new Set();
    for (const f of ["index.html", "html/captcha.html", "html/profile.html"]) {
      const s = read(f);
      for (const [, k] of s.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) used.add(k);
      for (const [, pairs] of s.matchAll(/data-i18n-attr="([^"]+)"/g)) pairs.split(";").forEach((p) => used.add(p.split(":")[1].trim()));
      for (const [, k] of s.matchAll(/\bt\("([^"]+)"/g)) used.add(k);
    }
    for (const f of [
      "js/home-player.js", "js/home-trail-core.js", "js/home-trail.js",
      "js/ads-core.js", "js/ads.js", "js/visits.js",
      "js/captcha.js", "js/profile-render.js", "js/main.js",
    ]) for (const [, k] of read(f).matchAll(/\bt\("([^"]+)"/g)) used.add(k);
    expect(used.size).toBeGreaterThan(60);
    for (const l of LANGS) expect([...used].filter((k) => !(k in DICT[l])), l).toEqual([]);
  });

  test("placeholders like {n} survive translation", () => {
    const EXPECTED = {
      "cap.step": "{n}{total}", "cap.grid.square": "{n}", "cap.scratch.wait": "{n}", "visits.sr": "{n}",
      "ads.label": "{brand}", "ads.alt.catsays": "{says}", "ads.alt.meme": "{title}", "pro.play": "{title}",
      "ads.alt.imgflip": "{name}", "ads.alt.memegen": "{says}", "ads.alt.httpcat": "{code}", "ads.alt.httpdog": "{code}",
    };
    for (const l of LANGS) for (const [k, v] of Object.entries(DICT[l])) {
      if (typeof v !== "string") continue;
      const holes = (s) => (s.match(/\{\w+\}/g) || []).sort();
      const en = EXPECTED[k];
      if (en) expect(holes(v).join(""), `${l} ${k}`).toBe(en.match(/\{\w+\}/g).sort().join(""));
      else expect(holes(v), `${l} ${k}`).toEqual([]);
    }
  });
});

test.describe("picking the language from the browser (Auto default)", () => {
  const cases = [
    [["vi-VN"], "vi", "Xem hồ sơ thật của tôi"],
    [["fr-CA", "en"], "fr", "Voir mon vrai profil"],
    [["zh-TW"], "zh-Hans", "查看我的真实主页"], // one Chinese: simplified
    [["pt-PT"], "pt-PT", "Ver o meu perfil real"],
    [["pt-BR"], "pt-PT", "Ver o meu perfil real"], // one Portuguese: European (Portugal)
    [["de-DE", "fr-FR"], "fr", "Voir mon vrai profil"], // no German, so the next language they listed
    [["en-GB", "vi"], "en", "View my real profile"], // English first wins
    [["ja-JP", "ko"], "en", "View my real profile"], // nothing we have: English
  ];
  for (const [langs, htmlLang, link] of cases) {
    test(`${langs.join(", ")} → ${htmlLang}`, async ({ page }) => {
      await speak(page, langs);
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("lang", htmlLang);
      await expect(page.locator(".real a")).toHaveText(link);
    });
  }

  test("the language switcher lives ONLY on html/profile.html (never on / or html/captcha.html)", async ({ page }) => {
    await speak(page, ["vi"]);
    for (const url of ["/", "/html/captcha.html"]) {
      await page.goto(url);
      await expect(page.locator("#lang-select, select")).toHaveCount(0);
    }
    await page.evaluate(() => localStorage.setItem("human", "1"));
    await page.goto("/html/profile.html");
    await expect(page.locator("#lang-select")).toHaveCount(1);
    await expect(page.locator("#lang-select")).toHaveValue("auto");
    await expect(page.locator("#lang-select")).toHaveAttribute("aria-label", DICT.vi["nav.lang"]);
    await expect(page.locator('#lang-select option[value="auto"]')).toHaveText(DICT.vi["nav.langAuto"]);
    // native labels stay untouched in every language
    await expect(page.locator('#lang-select option[translate="no"]')).toHaveText([
      "English", "Tiếng Việt", "Français", "中文", "Português",
    ]);
  });
});

test.describe("site-wide language switcher (#4)", () => {
  test("switching en-US browser → vi persists across profile, homepage, captcha, ads, counter, and Auto restores browser default", async ({ page }) => {
    const errors = watchErrors(page);
    await speak(page, ["en-US"]);
    await letIn(page);

    await page.goto("/html/profile.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#lang-select")).toHaveValue("auto");
    await expect(page.locator("#about h2")).toHaveText("About");

    // switch to Vietnamese
    await page.locator("#lang-select").selectOption("vi");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.locator("#lang-select")).toHaveValue("vi");
    await expect(page.locator("#about h2")).toHaveText(DICT.vi["h2.about"]);
    await expect(page.locator("#lang-select")).toHaveAttribute("aria-label", DICT.vi["nav.lang"]);
    await expect(page.locator('#lang-select option[translate="no"]')).toHaveText([
      "English", "Tiếng Việt", "Français", "中文", "Português",
    ]);
    expect(await missing(page)).toEqual([]);

    // homepage + localized ads + counter all render in Vietnamese
    const adFiles = [];
    page.on("request", (r) => r.url().includes("/assets/ads") && adFiles.push(new URL(r.url()).pathname));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.locator(".real a")).toHaveText(DICT.vi["home.real"]);
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    expect(adFiles).toEqual(["/assets/ads.vi.json"]);
    await expect(page.locator("#visits .visits-label")).toHaveText(DICT.vi["home.visits"]);
    expect(await missing(page)).toEqual([]);

    // rickCAPTCHA renders in Vietnamese
    await page.goto("/html/captcha.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page).toHaveTitle(DICT.vi["cap.title"]);
    await expect(page.locator(".escape")).toHaveText(DICT.vi["cap.escape"]);
    expect(await missing(page)).toEqual([]);

    // switch back to Auto on profile: removes storage key and restores en-US
    await page.goto("/html/profile.html");
    await page.locator("#lang-select").selectOption("auto");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#lang-select")).toHaveValue("auto");
    await expect(page.locator("#about h2")).toHaveText("About");
    const stored = await page.evaluate(() => ({
      local: localStorage.getItem("wikiepeidia-site-lang"),
      session: sessionStorage.getItem("wikiepeidia-site-lang"),
    }));
    expect(stored).toEqual({ local: null, session: null });
    expect(errors).toEqual([]);
  });

  test("switching vi-VN browser → en forces English across profile, homepage (ads.json) and captcha", async ({ page }) => {
    await speak(page, ["vi-VN"]);
    await letIn(page);

    await page.goto("/html/profile.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await page.locator("#lang-select").selectOption("en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#lang-select")).toHaveValue("en");
    await expect(page.locator("#about h2")).toHaveText("About");

    const adFiles = [];
    page.on("request", (r) => r.url().includes("/assets/ads") && adFiles.push(new URL(r.url()).pathname));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".real a")).toHaveText("View my real profile");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    expect(adFiles).toEqual(["/assets/ads.json"]);

    await page.goto("/html/captcha.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".escape")).toHaveText("I'm boring, just let me in →");
  });

  test("'I'm boring' one-visit ticket survives switching languages on html/profile.html (no bounce to captcha)", async ({ page }) => {
    const errors = watchErrors(page);
    await speak(page, ["en-US"]);

    await page.goto("/html/captcha.html");
    await page.getByRole("link", { name: /I'm boring/ }).click();
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    // verify human="1" is NOT set and let-in-once was already consumed on arrival
    expect(await page.evaluate(() => ({
      human: localStorage.getItem("human"),
      ticket: sessionStorage.getItem("let-in-once"),
    }))).toEqual({ human: null, ticket: null });

    // switch language twice: must stay on profile.html both times without setting human="1"
    await page.locator("#lang-select").selectOption("fr");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await expect(page.locator("#about h2")).toHaveText(DICT.fr["h2.about"]);
    expect(await page.evaluate(() => localStorage.getItem("human"))).toBeNull();

    await page.locator("#lang-select").selectOption("auto");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    expect(await page.evaluate(() => localStorage.getItem("human"))).toBeNull();

    // an ordinary manual reload afterwards still respects the one-visit ticket and sends back to captcha
    await page.reload();
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    expect(errors).toEqual([]);
  });

  test("origin isolation: only writes 'wikiepeidia-site-lang', never touches generic keys or 'wikiepeidia-rank-lang'", async ({ page }) => {
    await speak(page, ["en-US"]);
    // seed human + rank preference ONCE in a loaded document (not addInitScript, which would re-seed on reload)
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.setItem("human", "1");
      localStorage.setItem("wikiepeidia-rank-lang", "zh");
    });

    await page.goto("/html/profile.html");
    // must NOT read wikiepeidia-rank-lang
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#lang-select")).toHaveValue("auto");

    await page.locator("#lang-select").selectOption("pt");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");

    const storage = await page.evaluate(() => ({
      keys: Object.keys(localStorage).sort(),
      siteLang: localStorage.getItem("wikiepeidia-site-lang"),
      rankLang: localStorage.getItem("wikiepeidia-rank-lang"),
      sessionKeys: Object.keys(sessionStorage),
    }));
    expect(storage.siteLang).toBe("pt");
    expect(storage.rankLang).toBe("zh"); // untouched
    for (const forbidden of ["lang", "language", "locale"]) {
      expect(storage.keys).not.toContain(forbidden);
      expect(storage.sessionKeys).not.toContain(forbidden);
    }

    // switching back to Auto must leave wikiepeidia-rank-lang and human intact
    await page.locator("#lang-select").selectOption("auto");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(await page.evaluate(() => localStorage.getItem("wikiepeidia-rank-lang"))).toBe("zh");
    expect(await page.evaluate(() => localStorage.getItem("human"))).toBe("1");
    expect(await page.evaluate(() => localStorage.getItem("wikiepeidia-site-lang"))).toBeNull();
  });

  test("falls back to sessionStorage when localStorage is blocked or rejects writes over an existing value", async ({ page }) => {
    const errors = watchErrors(page);
    await speak(page, ["fr-FR"]);
    // simulate a quota-full / read-only localStorage that retains a stale "en" value while throwing on writes/removals
    await page.addInitScript(() => {
      const store = { human: "1", "wikiepeidia-site-lang": "en" };
      Object.defineProperty(window, "localStorage", {
        get: () => ({
          getItem: (k) => (k in store ? store[k] : null),
          setItem: () => { throw new DOMException("quota exceeded", "QuotaExceededError"); },
          removeItem: () => { throw new DOMException("read-only", "SecurityError"); },
        }),
      });
    });

    await page.goto("/html/profile.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // switching to zh falls back to sessionStorage and MUST beat the stale "en" in localStorage after reload
    await page.locator("#lang-select").selectOption("zh");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
    await expect(page.locator("#lang-select")).toHaveValue("zh");
    expect(await page.evaluate(() => sessionStorage.getItem("wikiepeidia-site-lang"))).toBe("zh");

    // switching back to Auto shadows the stuck localStorage value and restores navigator.languages (fr-FR)
    await page.locator("#lang-select").selectOption("auto");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("#lang-select")).toHaveValue("auto");
    expect(errors).toEqual([]);
  });

  test("clearing a durable human pass does not mint a fresh let-in-once ticket on language switch", async ({ page }) => {
    await speak(page, ["en-US"]);
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("human", "1"));
    await page.goto("/html/profile.html");
    await expect(page.locator("#lang-select")).toBeVisible();
    // visitor clears their durable pass after opening the profile
    await page.evaluate(() => localStorage.removeItem("human"));
    await page.locator("#lang-select").selectOption("vi");
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });

  test("cross-tab storage event syncs from current storage without writing a stale event value back", async ({ page }) => {
    await speak(page, ["en-US"]);
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("human", "1"));
    await page.goto("/html/profile.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // another tab wrote "vi" then "fr" before the stale "vi" StorageEvent reached this tab
    await page.evaluate(() => {
      localStorage.setItem("wikiepeidia-site-lang", "fr");
      dispatchEvent(new StorageEvent("storage", { key: "wikiepeidia-site-lang", oldValue: null, newValue: "vi" }));
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    expect(await page.evaluate(() => localStorage.getItem("wikiepeidia-site-lang"))).toBe("fr");
  });

  test("corrupted stored value falls back safely to Auto (navigator.languages)", async ({ page }) => {
    await speak(page, ["fr-FR"]);
    await letIn(page);
    await page.addInitScript(() => {
      try { localStorage.setItem("wikiepeidia-site-lang", "klingon"); } catch {}
    });
    await page.goto("/html/profile.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("#lang-select")).toHaveValue("auto");
  });
});

for (const lang of LANGS) {
  test.describe(`in ${lang}`, () => {
    test.beforeEach(({ page }) => speak(page, [lang]));
    const d = DICT[lang];

    test("homepage: all its text, the counter and the ads are translated", async ({ page }) => {
      const adFiles = [];
      page.on("request", (r) => r.url().includes("/assets/ads") && adFiles.push(new URL(r.url()).pathname));
      await page.goto("/");
      await expect(page).toHaveTitle(d["home.title"]);
      await expect(page.locator(".wix-ad .go")).toHaveText(d["home.wixGo"]);
      await expect(page.locator(".box h1 a")).toContainText(d["home.watch"]);
      await expect(page.locator(".marquee .unit").first()).toContainText(d["home.newHosting"]);
      await expect(page.locator("#sound")).toHaveAttribute("aria-label", d["home.soundOn"]);
      await expect(page.locator(".note").first()).toHaveText(d["home.note1"]);
      await expect(page.locator(".visits-label")).toHaveText(d["home.visits"]);
      await expect(page.locator("#visits .sr")).toContainText(d["visits.sr"].split("{n}")[0]);
      await expect(page.locator("#ads[data-ready]")).toBeAttached();
      expect(adFiles).toEqual([`/assets/ads.${lang}.json`]);
      const ad = page.locator("#ads .ad").first();
      await expect(ad.locator(".ad-tag")).toHaveText(d["ads.tag"]);
      await expect(ad.locator(".ad-x")).toHaveAttribute("aria-label", d["ads.close"]);
      const own = require(`../../assets/ads.${lang}.json`);
      expect(own.map((a) => a.headline)).toContain(await ad.locator(".ad-h").textContent());
      await ad.locator(".ad-x").click(); // also the first click on the page, which turns the sound on
      expect(d["ads.closed"]).toContain(await page.locator(".ad-gone").first().textContent());
      await expect(page.locator("#sound")).toHaveAttribute("aria-label", d["home.soundOff"]);
      expect(await missing(page)).toEqual([]);
    });

    test("captcha: every step speaks the language (the lyric itself stays Rick's English)", async ({ page }) => {
      await page.goto("/html/captcha.html");
      await expect(page).toHaveTitle(d["cap.title"]);
      await expect(page.locator("#step")).toHaveText(d["cap.step"].replace("{n}", 1).replace("{total}", 5));
      await expect(page.getByRole("heading", { name: d["cap.robot.h"] })).toBeVisible();
      await expect(page.getByLabel(d["cap.robot.label"])).toBeVisible();
      await expect(page.locator(".escape")).toHaveText(d["cap.escape"]);
      for (const s of ["grid", "lyric", "whack", "scratch"]) await page.evaluate((s) => go(s), s);
      await page.evaluate(() => go("lyric"));
      await expect(page.locator("#lyric-line")).toHaveText(/^(Never gonna|We're no strangers)/);
      await page.locator("#lyric-in").fill("nope");
      await page.keyboard.press("Enter");
      expect(d["cap.lyric.wrong"]).toContain(await page.locator('[data-stage="lyric"] .hint').textContent());
      await page.evaluate(() => go("whack"));
      await expect(page.locator(".hole.up")).toHaveAttribute("aria-label", d["cap.whack.rick"]);
      await page.evaluate(() => go("scratch"));
      await expect(page.locator("#scratch-done")).toHaveText(/\S/);
      expect(await missing(page)).toEqual([]);
    });

    test("profile: headings, switcher, about, groups, stats, repos, videos, games and crashed widget are translated", async ({ page }) => {
      await letIn(page);
      await page.goto("/html/profile.html");
      await expect(page.locator("#lang-select")).toHaveAttribute("aria-label", d["nav.lang"]);
      await expect(page.locator('#lang-select option[value="auto"]')).toHaveText(d["nav.langAuto"]);
      await expect(page.locator("#about h2")).toHaveText(d["h2.about"]);
      await expect(page.locator(".nav ul a").first()).toHaveText(d["nav.about"]);
      await expect(page.locator("dd").first()).toHaveText(d["dd.profession"]);
      await expect(page.locator("#stack-list h3", { hasText: d["group.Database"] })).toHaveCount(1);
      await expect(page.locator("#game-list a", { hasText: d["name.AI chatbots (all of them)"] })).toHaveCount(1); // worded names too
      await expect(page.locator("#stack-list a", { hasText: "Python" })).toHaveCount(1); // names stay names
      await expect(page.locator("#stack-list .rare").first()).toHaveText(d["pro.rare"]);
      await expect(page.locator("#stats-list .card", { hasText: d["stat.readme pet"] })).toHaveCount(1);
      await expect(page.locator("#project-list .project p").first()).toHaveText(d["proj.desc.Internship-project"]);
      await expect(page.locator("#video-list blockquote").first()).toHaveText(d["video.quote.A-yt1UTzRFM"]);
      expect(d["games.errors"]).toContain(await page.locator("#game-error").textContent());
      await page.locator("#game-retry").click();
      await expect(page.locator("#game-error")).toHaveText(d["games.retrying"]);
      await expect(page.locator("#bank figcaption")).toHaveText(d["pro.bankCaption"]);
      expect(await missing(page)).toEqual([]);
    });

    test("no WCAG 2.2 AA problems on any page in this language", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await letIn(page); // the captcha then shows its last screen; its other steps are checked in tests/a11y.spec.js
      for (const url of ["/", "/html/captcha.html", "/html/profile.html"]) {
        await page.goto(url);
        if (url === "/") await expect(page.locator("#ads[data-ready]")).toBeAttached();
        await revealAll(page);
        expect(await checkA11y(page), url).toEqual([]);
      }
    });
  });
}

for (const [label, code] of [["French (the longest words)", "fr"], ["Portuguese", "pt"]]) {
  test.describe(`phone, ${label}`, () => {
    test.use(PHONE);
    test.beforeEach(async ({ page }) => { await speak(page, [code]); await letIn(page); });

    for (const url of ["/", "/html/captcha.html", "/html/profile.html"]) {
      test(`${url}: nothing scrolls sideways`, async ({ page }) => {
        await page.goto(url);
        await revealAll(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      });
    }
  });
}

test("a language whose ad file is missing still gets ads (the English ones)", async ({ page }) => {
  await speak(page, ["vi"]);
  await page.route("**/assets/ads.vi.json", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await expect(page.locator("#ads[data-ready]")).toBeAttached();
  const en = require("../../assets/ads.json").map((a) => a.headline);
  expect(en).toContain(await page.locator("#ads .ad .ad-h").first().textContent());
  await expect(page.locator("#ads .ad .ad-tag").first()).toHaveText(DICT.vi["ads.tag"]); // the frame is still Vietnamese
});

test("the translated ad files: the same ads, still short, still no links", () => {
  const en = require("../../assets/ads.json");
  for (const l of LANGS) {
    const ads = require(`../../assets/ads.${l}.json`);
    expect(ads.length, l).toBe(en.length);
    ads.forEach((a, i) => {
      for (const k of ["id", "style", "img", "emoji", "rick", "go", "meme", "code", "says"]) expect(a[k], `${l} ${a.id}.${k}`).toEqual(en[i][k]);
      for (const k of ["brand", "headline", "body", "cta", "punch"]) expect(a[k], `${l} ${a.id}.${k}`).toEqual(expect.any(String));
      expect(a.headline.length, `${l} ${a.id}.headline`).toBeLessThanOrEqual(70);
      expect(a.body.length, `${l} ${a.id}.body`).toBeLessThanOrEqual(110);
      expect(a.cta.length, `${l} ${a.id}.cta`).toBeLessThanOrEqual(24);
      expect(JSON.stringify(a), `${l} ${a.id}`).not.toMatch(/https?:|www\./i);
    });
    expect(new Set(ads.map((a) => a.headline)).size, l).toBe(ads.length);
  }
});
