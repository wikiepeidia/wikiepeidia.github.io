// Unit tests for js/ads-core.js and all five localized parody ad catalogs (assets/ads*.json — 760+ records).
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const CORE = require("../../js/ads-core");

const EN_ADS = require("../../assets/ads.json");
const LANG_FILES = [
  ["en", EN_ADS],
  ["vi", require("../../assets/ads.vi.json")],
  ["fr", require("../../assets/ads.fr.json")],
  ["zh", require("../../assets/ads.zh.json")],
  ["pt", require("../../assets/ads.pt.json")],
];

// Deterministic PRNG (mulberry32) for repeatable unit tests.
const seeded = (seed = 1337) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

describe("js/ads-core.js pure helpers", () => {
  it("esc neutralizes HTML/attribute XSS characters", () => {
    assert.equal(CORE.esc(`<img src="x" onerror='alert(1)&'>`), "&#60;img src=&#34;x&#34; onerror=&#39;alert(1)&#38;&#39;&#62;");
    assert.equal(CORE.esc(404), "404");
  });

  it("memeText escapes spaces, underscores, hyphens, and memegen special tokens", () => {
    assert.equal(CORE.memeText("hello world"), "hello_world");
    assert.equal(CORE.memeText("a_b-c"), "a__b--c");
    assert.equal(CORE.memeText("what? 100% #1 / a\\b <c> \"d\" &"), "what~q_100~p_~h1_~s_a~bb_~lc~g_''d''_~a");
  });

  it("https only allows https:// URLs", () => {
    assert.equal(CORE.https("https://example.com/a.png"), "https://example.com/a.png");
    for (const bad of ["http://example.com/a.png", "javascript:alert(1)", "data:image/png;base64,AA", "", null, 123]) {
      assert.throws(() => CORE.https(bad), /https/);
    }
  });

  it("resolveAdLink allows only rickroll or own-property GO keys (blocks prototype pollution)", () => {
    assert.equal(CORE.resolveAdLink({ rick: true }), CORE.RICK);
    assert.equal(CORE.resolveAdLink({ rick: true, go: "wix" }), CORE.RICK);
    for (const [k, url] of Object.entries(CORE.GO)) {
      assert.equal(CORE.resolveAdLink({ go: k }), url);
    }
    for (const bad of ["nowhere", "toString", "__proto__", "constructor", "hasOwnProperty", "https://evil.com/", "javascript:alert(1)"]) {
      assert.equal(CORE.resolveAdLink({ go: bad }), "");
    }
    assert.equal(CORE.resolveAdLink({}), "");
  });

  it("resolveAdStyle randomizes valid styles and leaves unknown styles verbatim for escaping", () => {
    const rng = seeded(42);
    const seen = new Set();
    for (let i = 0; i < 60; i++) seen.add(CORE.resolveAdStyle({ style: "saas" }, rng));
    assert.equal(seen.size, CORE.STYLES.length);
    assert.equal(CORE.resolveAdStyle({ style: '"><script>' }, rng), '"><script>');
  });

  it("pickArt draws across emoji, kaomoji (short in compact mode), and emoticon pools", () => {
    const rng = seeded(99);
    const kinds = new Set();
    let sawOwnEmoji = false;
    for (let i = 0; i < 300; i++) {
      const a = CORE.pickArt({ emoji: "🦄" }, true, rng);
      kinds.add(a.kind);
      if (a.kind === "emoji" && a.text === "🦄") sawOwnEmoji = true;
      if (a.kind === "kaomoji") assert.ok(a.text.length <= 7, `compact kaomoji too long: ${a.text}`);
      assert.ok(a.text.length > 0);
    }
    assert.deepEqual([...kinds].sort(), ["emoji", "emoticon", "kaomoji"]);
    assert.ok(sawOwnEmoji);
  });

  it("pickOther avoids immediate repeats when list has 2+ items and handles 1-item list", () => {
    const rng = seeded(7);
    assert.equal(CORE.pickOther(["only"], "only", rng), "only");
    let prev = "a";
    for (let i = 0; i < 50; i++) {
      const next = CORE.pickOther(["a", "b", "c"], prev, rng);
      assert.notEqual(next, prev);
      prev = next;
    }
  });

  it("createDeck deals every ad once per cycle and avoids immediate repeat across wrap boundaries", () => {
    const items = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];
    const deck = CORE.createDeck(items, seeded(123));
    const round1 = Array.from({ length: 5 }, () => deck().id);
    assert.deepEqual([...round1].sort(), [1, 2, 3, 4, 5]);

    // Stress avoid-repeat across 100 consecutive draws on a tiny 2-item deck
    const tiny = CORE.createDeck([{ id: 10 }, { id: 20 }], seeded(456));
    let last = tiny().id;
    for (let i = 0; i < 100; i++) {
      const cur = tiny(last).id;
      assert.notEqual(cur, last);
      last = cur;
    }

    // 1-item deck still terminates
    const solo = CORE.createDeck([{ id: 1 }], seeded(1));
    assert.equal(solo(1).id, 1);
  });

  it("buildChaosAd populates valid says/meme/code/go fields for every chaos image kind", () => {
    const rng = seeded(777);
    const base = { id: 1, img: "duck", emoji: "🦆" };
    const cs = CORE.buildChaosAd("catsays", base, rng);
    assert.ok(CORE.CAT_SAYS.includes(cs.says));
    const mg = CORE.buildChaosAd("memegen", base, rng);
    assert.ok(mg.says.includes(" / "));
    assert.ok(CORE.MEMEGEN.includes(mg.meme));
    const st = CORE.buildChaosAd("status", base, rng);
    assert.ok(CORE.CODES.includes(st.code));
    const th = CORE.buildChaosAd("thumb", base, rng);
    assert.ok(CORE.VIDEOS.includes(th.go));
  });

  it("planExtras fills blank space edge-to-edge without overflow and respects MAX_EXTRAS cap", () => {
    const cases = [
      [["mobile", "mobile"], 380, []],
      [["square", "square", "square"], 736, []],
      [["leaderboard"], 760, []],
      [["mobile", "mobile"], 1888, ["mobile", "mobile", "mobile"]],
      [["leaderboard"], 1888, ["leaderboard", "mobile"]],
      [["square", "skyscraper", "square"], 1888, ["skyscraper", "square", "skyscraper", "square"]],
      [["skyscraper", "square", "skyscraper"], 1888, ["square", "skyscraper", "square", "skyscraper", "skyscraper"]],
      [["square", "square", "square"], 1920, ["square", "square"]],
    ];
    for (const [base, width, want] of cases) {
      const got = CORE.planExtras(base, width);
      assert.deepEqual(got, want, `planExtras(${JSON.stringify(base)}, ${width})`);
      const all = [...base, ...got];
      const totalWidth = all.reduce((s, k) => s + CORE.WIDTHS[k], 0) + (all.length - 1) * CORE.GAP;
      if (got.length > 0) assert.ok(totalWidth <= width - 4, `overflowed ${width}: ${totalWidth}`);
    }
    const capped = CORE.planExtras(["skyscraper", "square", "skyscraper"], 50000);
    assert.equal(capped.length, CORE.MAX_EXTRAS);
  });

  it("parseAdsPayload separates valid ads, adblock noop surrogates, and broken server payloads", () => {
    const valid = CORE.parseAdsPayload(JSON.stringify([
      { id: 1, headline: "H", cta: "C", punch: "P" },
      { id: 2, headline: "missing cta" },
      null,
    ]));
    assert.equal(valid.length, 1);
    assert.equal(valid[0].id, 1);

    for (const noop of ["", "   \n  ", "{}"]) {
      assert.throws(() => CORE.parseAdsPayload(noop), (err) => err && err.blocked === true);
    }
    for (const bad of ["<html>404</html>", "null", "42", '{"error":"down"}']) {
      assert.throws(() => CORE.parseAdsPayload(bad), (err) => err && !err.blocked);
    }
  });
});

describe("parody ad catalogs (assets/ads*.json across all 5 languages)", () => {
  const KINDS = ["cat", "catsays", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "memegen", "status", "thumb", "any"];
  const SCAM = /\b(credit card|bank account|social security|password|sign in|log in|you won(?!['’]t)|claim your prize|act now|wire transfer|urgent|crypto wallet|seed phrase)\b/i;

  it("English catalog has >= 150 unique ads, full variety, uncle @chinhang868 & rank/leaderboard/details ads", () => {
    assert.ok(EN_ADS.length >= 150, `expected >= 150 ads, got ${EN_ADS.length}`);
    assert.equal(new Set(EN_ADS.map((a) => a.id)).size, EN_ADS.length);
    assert.equal(new Set(EN_ADS.map((a) => a.headline)).size, EN_ADS.length);
    for (const s of CORE.STYLES) assert.ok(EN_ADS.some((a) => a.style === s), `unused style: ${s}`);
    for (const k of KINDS) assert.ok(EN_ADS.some((a) => a.img === k), `unused img kind: ${k}`);
    for (const key of ["wix", "rank", "leaderboard", "details", "chinhang868", "Nqevme5sKzY", "FEdH8OJEzDo"]) {
      assert.ok(EN_ADS.some((a) => a.go === key), `missing required GO ad: ${key}`);
    }
    assert.ok(EN_ADS.filter((a) => a.rick).length >= 3);
  });

  for (const [lang, ads] of LANG_FILES) {
    it(`assets/ads${lang === "en" ? "" : "." + lang}.json: all ${ads.length} records valid, aligned, short, link-free, non-scammy`, () => {
      assert.equal(ads.length, EN_ADS.length);
      for (let i = 0; i < ads.length; i++) {
        const a = ads[i], en = EN_ADS[i];
        for (const field of ["id", "style", "img", "emoji", "rick", "go", "meme", "code", "says"]) {
          assert.equal(a[field], en[field], `${lang} #${a.id}.${field}`);
        }
        for (const field of ["brand", "headline", "body", "cta", "punch"]) {
          assert.ok(typeof a[field] === "string" && a[field].trim().length > 0, `${lang} #${a.id}.${field} empty`);
        }
        assert.ok(a.headline.length <= 70, `${lang} #${a.id} headline too long (${a.headline.length})`);
        assert.ok(a.body.length <= 110, `${lang} #${a.id} body too long (${a.body.length})`);
        assert.ok(a.cta.length <= 24, `${lang} #${a.id} cta too long (${a.cta.length})`);
        assert.ok(CORE.STYLES.includes(a.style), `${lang} #${a.id} invalid style ${a.style}`);
        assert.ok(KINDS.includes(a.img), `${lang} #${a.id} invalid img ${a.img}`);
        if ("go" in a) assert.ok(Object.hasOwn(CORE.GO, a.go), `${lang} #${a.id} invalid go ${a.go}`);
        if (a.meme) assert.ok(CORE.MEMEGEN.includes(a.meme), `${lang} #${a.id} invalid meme ${a.meme}`);
        if (a.code) assert.ok(CORE.CODES.includes(a.code), `${lang} #${a.id} invalid code ${a.code}`);
        const blob = `${a.brand} ${a.headline} ${a.body} ${a.cta} ${a.punch}`;
        assert.doesNotMatch(blob, /https?:\/\//i, `${lang} #${a.id} embeds a raw URL`);
        assert.doesNotMatch(blob, SCAM, `${lang} #${a.id} has scammy wording`);
      }
    });
  }
});
