// Unit tests for js/i18n-core.js and complete 5-language dictionary parity across all pages and scripts.
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const I18N_CORE = require("../../js/i18n-core");

const ROOT = path.resolve(__dirname, "../..");
const NON_EN = ["vi", "fr", "zh", "pt"];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const fakeStore = (initial = {}, { throwOnGet = false } = {}) => {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      if (throwOnGet) throw new Error("SecurityError");
      return map.has(k) ? map.get(k) : null;
    },
  };
};

const loadAllDicts = () => {
  const out = {};
  const I18N = { add: (all) => { for (const l in all) Object.assign((out[l] ||= {}), all[l]); }, apply() {} };
  for (const name of ["home", "captcha", "profile"]) {
    new Function("I18N", read(`js/i18n/${name}.js`))(I18N);
  }
  return out;
};

describe("js/i18n-core.js", () => {
  it("uses strict site-scoped storage key isolated from wikiepeidia/wikiepeidia", () => {
    assert.equal(I18N_CORE.KEY, "wikiepeidia-site-lang");
    assert.notEqual(I18N_CORE.KEY, "wikiepeidia-rank-lang");
    assert.deepEqual(I18N_CORE.LANGS, ["en", "vi", "fr", "zh", "pt"]);
  });

  it("normalizeChoice accepts valid langs and coerces everything else to auto", () => {
    for (const l of I18N_CORE.LANGS) assert.equal(I18N_CORE.normalizeChoice(l), l);
    for (const bad of ["auto", "EN", "vi-VN", "de", "", null, undefined, 42, {}, "__proto__"]) {
      assert.equal(I18N_CORE.normalizeChoice(bad), "auto");
    }
  });

  it("readChoiceFrom prioritizes sessionStorage fallback (including 'auto' shadow) over stale localStorage", () => {
    const K = I18N_CORE.KEY;
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({ [K]: "zh" }), fakeStore({ [K]: "en" })), "zh");
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({ [K]: "auto" }), fakeStore({ [K]: "en" })), "auto");
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({}), fakeStore({ [K]: "fr" })), "fr");
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({ [K]: "bogus" }), fakeStore({ [K]: "pt" })), "pt");
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({}, { throwOnGet: true }), fakeStore({ [K]: "vi" })), "vi");
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({ [K]: "vi" }), fakeStore({}, { throwOnGet: true })), "vi");
    assert.equal(I18N_CORE.readChoiceFrom(fakeStore({}, { throwOnGet: true }), fakeStore({}, { throwOnGet: true })), "auto");
    assert.equal(I18N_CORE.readChoiceFrom(null, null), "auto");
  });

  it("pickBrowserLang resolves locale subtags and priority lists accurately", () => {
    const cases = [
      [["vi-VN"], "en", "vi"],
      [["fr-CA", "en"], "en", "fr"],
      [["zh-TW"], "en", "zh"],
      [["zh-Hant-HK"], "en", "zh"],
      [["pt-PT"], "en", "pt"],
      [["pt-BR"], "en", "pt"],
      [["de-DE", "fr-FR", "vi"], "en", "fr"],
      [["en-GB", "vi"], "en", "en"],
      [["ja-JP", "ko-KR"], "en", "en"],
      [[], "vi-VN", "vi"],
      [null, "pt-BR", "pt"],
      [[], "", "en"],
    ];
    for (const [langs, fb, want] of cases) {
      assert.equal(I18N_CORE.pickBrowserLang(langs, fb), want, JSON.stringify({ langs, fb }));
    }
  });

  it("resolveLang respects explicit choices and falls back to browser languages for auto", () => {
    assert.equal(I18N_CORE.resolveLang("auto", ["fr-FR"]), "fr");
    assert.equal(I18N_CORE.resolveLang("vi", ["en-US"]), "vi");
    assert.equal(I18N_CORE.resolveLang("en", ["vi-VN"]), "en");
    assert.equal(I18N_CORE.resolveLang("invalid", ["vi-VN"]), "en");
  });

  it("htmlLangFor maps zh -> zh-Hans and pt -> pt-PT", () => {
    assert.equal(I18N_CORE.htmlLangFor("en"), "en");
    assert.equal(I18N_CORE.htmlLangFor("vi"), "vi");
    assert.equal(I18N_CORE.htmlLangFor("fr"), "fr");
    assert.equal(I18N_CORE.htmlLangFor("zh"), "zh-Hans");
    assert.equal(I18N_CORE.htmlLangFor("pt"), "pt-PT");
  });

  it("fill interpolates named placeholders and preserves arrays / unknown tokens", () => {
    assert.equal(I18N_CORE.fill("Step {n} of {total}", { n: 2, total: 5 }), "Step 2 of 5");
    assert.equal(I18N_CORE.fill("Count: {n}", { n: 0 }), "Count: 0");
    assert.equal(I18N_CORE.fill("{a}-{a}-{b}", { a: "x" }), "x-x-{b}");
    const arr = ["a", "b"];
    assert.equal(I18N_CORE.fill(arr, { n: 1 }), arr);
    assert.equal(I18N_CORE.fill("plain"), "plain");
  });

  it("createFallbackI18n provides safe English no-op runtime", () => {
    const fb = I18N_CORE.createFallbackI18n();
    assert.equal(fb.lang, "en");
    assert.equal(fb.choice, "auto");
    assert.equal(fb.t("cap.step", "Step {n} of {total}", { n: 1, total: 5 }), "Step 1 of 5");
    assert.doesNotThrow(() => { fb.setLanguage("vi"); fb.syncLanguage(); fb.add({}); fb.apply(); });
    assert.equal(fb.missing.size, 0);
  });
});

describe("translation dictionaries (vi, fr, zh, pt)", () => {
  const DICT = loadAllDicts();

  it("all four non-English languages share the exact same keys, none empty, matching array lengths", () => {
    const baseKeys = Object.keys(DICT.vi).sort();
    assert.ok(baseKeys.length > 180, `expected >180 keys, got ${baseKeys.length}`);
    for (const l of NON_EN) {
      assert.deepEqual(Object.keys(DICT[l]).sort(), baseKeys, `key mismatch in ${l}`);
      for (const [k, v] of Object.entries(DICT[l])) {
        assert.ok(v && (typeof v === "string" ? v.trim().length > 0 : v.length > 0), `empty value: ${l}.${k}`);
        if (Array.isArray(DICT.vi[k])) {
          assert.ok(Array.isArray(v), `${l}.${k} should be an array`);
          assert.equal(v.length, DICT.vi[k].length, `array length mismatch: ${l}.${k}`);
          for (const item of v) assert.ok(typeof item === "string" && item.trim().length > 0, `empty array item in ${l}.${k}`);
        }
      }
    }
  });

  it("every key referenced in HTML and JS files exists in vi, fr, zh and pt", () => {
    const used = new Set();
    for (const f of ["index.html", "html/captcha.html", "html/profile.html"]) {
      const s = read(f);
      for (const [, k] of s.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) used.add(k);
      for (const [, pairs] of s.matchAll(/data-i18n-attr="([^"]+)"/g)) {
        pairs.split(";").forEach((p) => used.add(p.split(":")[1].trim()));
      }
    }
    const jsFiles = [
      "js/home-player.js", "js/home-trail-core.js", "js/home-trail.js",
      "js/ads-core.js", "js/ads.js", "js/visits.js",
      "js/captcha.js", "js/profile-render.js", "js/main.js",
    ];
    for (const f of jsFiles) {
      const s = read(f);
      for (const [, k] of s.matchAll(/\bt\("([^"]+)"/g)) used.add(k);
    }
    assert.ok(used.size > 60);
    for (const l of NON_EN) {
      const missing = [...used].filter((k) => !(k in DICT[l]));
      assert.deepEqual(missing, [], `missing keys in ${l}`);
    }
  });

  it("placeholder tokens match exactly in every language", () => {
    const EXPECTED = {
      "cap.step": ["{n}", "{total}"],
      "cap.grid.square": ["{n}"],
      "cap.scratch.wait": ["{n}"],
      "visits.sr": ["{n}"],
      "ads.label": ["{brand}"],
      "ads.alt.catsays": ["{says}"],
      "ads.alt.meme": ["{title}"],
      "pro.play": ["{title}"],
      "ads.alt.imgflip": ["{name}"],
      "ads.alt.memegen": ["{says}"],
      "ads.alt.httpcat": ["{code}"],
      "ads.alt.httpdog": ["{code}"],
    };
    const holes = (s) => (s.match(/\{\w+\}/g) || []).sort();
    for (const l of NON_EN) {
      for (const [k, v] of Object.entries(DICT[l])) {
        if (typeof v !== "string") continue;
        assert.deepEqual(holes(v), EXPECTED[k] ? [...EXPECTED[k]].sort() : [], `placeholder mismatch in ${l}.${k}`);
      }
    }
  });

  it("dictionary files do not throw when js/i18n.js failed to load (I18N undefined)", () => {
    for (const name of ["home", "captcha", "profile"]) {
      assert.doesNotThrow(() => new Function(read(`js/i18n/${name}.js`))(), `js/i18n/${name}.js threw without I18N`);
    }
  });
});
