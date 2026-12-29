// Unit tests for js/data.js schema integrity and js/profile-render.js pure HTML template builders.
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { USER, SITE } = require("../../js/data");
const R = require("../../js/profile-render");

const ROOT = path.resolve(__dirname, "../..");
const VALID_FLAGS = new Set(["plate", "rare", "wide", "say"]);

const loadProfileDict = () => {
  const out = {};
  const I18N = { add: (all) => { for (const l in all) Object.assign((out[l] ||= {}), all[l]); }, apply() {} };
  new Function("I18N", fs.readFileSync(path.join(ROOT, "js/i18n/profile.js"), "utf8"))(I18N);
  return out;
};

describe("js/data.js schema and README mirror invariants", () => {
  const DICT = loadProfileDict();

  it("exports USER='wikiepeidia' and all expected top-level SITE sections", () => {
    assert.equal(USER, "wikiepeidia");
    for (const k of ["tools", "projects", "stats", "quote", "videos", "oldSites", "socials", "games", "support", "bank"]) {
      assert.ok(SITE[k], `missing SITE.${k}`);
    }
  });

  it("every tool, social, and game group has valid URLs, valid flags, and translations in all 4 languages", () => {
    const allGroups = [...SITE.tools, ...SITE.socials, ...SITE.games.groups];
    assert.ok(allGroups.length >= 20);
    for (const { group, items } of allGroups) {
      assert.ok(group && items.length > 0, `empty group: ${group}`);
      for (const l of ["vi", "fr", "zh", "pt"]) {
        assert.ok(DICT[l][`group.${group}`], `missing group.${group} in ${l}`);
      }
      for (const [name, url, icon, flags = ""] of items) {
        assert.ok(name.trim().length > 0);
        assert.match(url, /^https:\/\//, `non-https url for ${name}: ${url}`);
        if (icon) assert.match(icon, /^https:\/\//, `non-https icon for ${name}: ${icon}`);
        for (const f of flags.split(" ").filter(Boolean)) {
          assert.ok(VALID_FLAGS.has(f), `invalid flag "${f}" on ${name}`);
          if (f === "say") {
            for (const l of ["vi", "fr", "zh", "pt"]) {
              assert.ok(DICT[l][`name.${name}`], `missing name.${name} in ${l}`);
            }
          }
        }
      }
    }
  });

  it("projects, stats (including readme pet & rank/details links), videos, oldSites, support and bank are valid", () => {
    const anser = SITE.projects.find((p) => p.repo === "ANSER-Logistics");
    assert.ok(anser && anser.org === true);
    for (const p of SITE.projects) {
      assert.ok(p.repo && p.title && p.desc && p.tags.length > 0);
      for (const l of ["vi", "fr", "zh", "pt"]) {
        assert.ok(DICT[l][`proj.title.${p.repo}`], `missing proj.title.${p.repo} in ${l}`);
        assert.ok(DICT[l][`proj.desc.${p.repo}`], `missing proj.desc.${p.repo} in ${l}`);
      }
    }

    const rankCard = SITE.stats.find((s) => s.label === "rank & streaks");
    const petCard = SITE.stats.find((s) => s.label === "readme pet");
    assert.ok(rankCard && rankCard.links.some((l) => l.url.endsWith("/wikiepeidia/")));
    assert.ok(rankCard.links.some((l) => l.url.endsWith("/wikiepeidia/details.html")));
    assert.ok(petCard && petCard.src.endsWith("/pet.svg"));
    assert.ok(petCard.links.some((l) => l.url.endsWith("/wikiepeidia/leaderboard/")));
    assert.ok(petCard.links.some((l) => l.url.includes("/issues/new")));

    const backend = SITE.tools.find((g) => g.group === "Backend");
    const rust = backend.items.find(([name]) => name === "Rust");
    assert.ok(rust, "Rust missing from Backend tools");
    assert.match(rust[2], /\/rust-tile\.svg$/);
    assert.ok(!(rust[3] || "").split(" ").includes("rare"), "Rust must not be flagged rare");

    assert.equal(SITE.games.errors.length, 10);
    assert.match(SITE.bank.light, /^https:\/\//);
    assert.match(SITE.bank.dark, /^https:\/\//);
    assert.equal(SITE.bank.size.length, 2);
  });
});

describe("js/profile-render.js pure template builders", () => {
  const spyT = (key, en, vars) => `[${key}:${vars ? JSON.stringify(vars) : en}]`;

  it("chip handles plate, wide, rare, say, and text-only flags", () => {
    const html = R.chip(["AdamW optimizer", "https://example.com", "https://example.com/i.svg", "plate wide rare say"], spyT);
    assert.match(html, /class="plate wide"/);
    assert.match(html, /\[name\.AdamW optimizer:AdamW optimizer\]/);
    assert.match(html, /<small class="rare">\[pro\.rare:rarely used\]<\/small>/);
    assert.match(html, /target="_blank" rel="noreferrer"/);

    const noIcon = R.chip(["PlainTool", "https://example.com", ""], spyT);
    assert.doesNotMatch(noIcon, /<img/);
    assert.match(noIcon, />PlainTool</);
  });

  it("picture renders dark <source> only when dark URL is provided and attaches dimensions", () => {
    const dual = R.picture("https://a/l.png", "https://a/d.png", "Alt", [100, 50]);
    assert.match(dual, /<source media="\(prefers-color-scheme: dark\)" srcset="https:\/\/a\/d\.png">/);
    assert.match(dual, /width="100" height="50"/);

    const single = R.picture("https://a/l.png", null, "Alt");
    assert.doesNotMatch(single, /<source/);
    assert.doesNotMatch(single, /width=/);
  });

  it("renderProjects prefixes personal repos with USER and keeps org repos bare", () => {
    const html = R.renderProjects([
      { repo: "my-app", title: "My App", desc: "Desc", tags: ["JS"] },
      { repo: "ANSER-Logistics", org: true, title: "ANSER", desc: "Org", tags: ["TS"] },
    ], "wikiepeidia", spyT);
    assert.match(html, /href="https:\/\/github\.com\/wikiepeidia\/my-app"/);
    assert.match(html, /href="https:\/\/github\.com\/ANSER-Logistics"/);
    assert.match(html, /\[proj\.title\.my-app:My App\]/);
  });

  it("renderStats supports both links arrays and legacy single link, plus wide/tall modifiers", () => {
    const html = R.renderStats([
      {
        label: "rank & streaks", src: "https://a/r.svg", alt: "Rank", wide: true, tall: true,
        links: [{ url: "https://a/1", text: "One", key: "stat.link.one" }, { url: "https://a/2", text: "Two", key: "stat.link.two" }],
      },
      { label: "plain", src: "https://a/p.svg", alt: "Plain", link: { url: "https://a/3", text: "Three" } },
    ], spyT);
    assert.match(html, /class="card glow wide tall"/);
    assert.match(html, /\[stat\.link\.one:One\]/);
    assert.match(html, /\[stat\.link\.two:Two\]/);
    assert.match(html, /\[stat\.link\.plain:Three\]/);
  });

  it("renderVideos, renderOldSites, renderQuote, renderNowPlaying, renderSupport, and renderBank render cleanly", () => {
    const vids = R.renderVideos([{ id: "abc123", title: "Vid", quote: "Q", start: 46 }], spyT);
    assert.match(vids, /youtube-nocookie\.com\/embed\/abc123\?autoplay=1&start=46/);
    assert.match(vids, /youtu\.be\/abc123\?t=46/);

    const sites = R.renderOldSites([{ title: "XP", url: "https://dtichoai.wixsite.com/windowsxp", year: "2018", quote: "Q" }], spyT);
    assert.match(sites, /data-sandbox="allow-scripts allow-same-origin allow-popups allow-forms"/);
    assert.match(sites, /<span>2018<\/span>/);

    const quoteHtml = R.renderQuote(SITE.quote, spyT);
    assert.match(quoteHtml, /class="ai-quote"/);

    const nowHtml = R.renderNowPlaying(spyT);
    assert.match(nowHtml, /id="game-error"/);
    assert.match(nowHtml, /id="game-retry"/);
    assert.match(nowHtml, /&lt;\/dvi/);

    const supHtml = R.renderSupport(SITE.support);
    assert.match(supHtml, /Buy me a coffee/);

    const bankHtml = R.renderBank(SITE.bank, spyT);
    assert.match(bankHtml, /\[pro\.bankCaption:Scan to transfer · Tap to enlarge\]/);
  });
});
