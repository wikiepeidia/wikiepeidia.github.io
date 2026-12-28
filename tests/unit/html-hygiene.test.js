// Static HTML separation, zero-inline, CSP-readiness, neutral naming, and local asset integrity checks.
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const HTML_FILES = ["index.html", "html/captcha.html", "html/profile.html", "html/index.html"];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

describe("HTML separation & zero-inline hygiene", () => {
  for (const file of HTML_FILES) {
    describe(file, () => {
      const html = read(file);

      it("has zero inline <style> blocks", () => {
        assert.doesNotMatch(html, /<style\b/i);
      });

      it("has zero inline <script> blocks (every <script> loads an external src and has an empty body)", () => {
        const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
        for (const [, attrs, body] of scripts) {
          assert.match(attrs, /\bsrc="[^"]+"/i, `inline script without src in ${file}`);
          assert.equal(body.trim(), "", `non-empty <script> body in ${file}`);
        }
      });

      it("has zero inline event handler attributes (on*=)", () => {
        assert.doesNotMatch(html, /\s+on[a-z]+\s*=/i);
      });

      it("has zero inline style= attributes", () => {
        assert.doesNotMatch(html, /\s+style\s*=/i);
      });

      it("references only local assets that exist on disk", () => {
        const dir = path.dirname(path.join(ROOT, file));
        const refs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/gi)].map((m) => m[1]);
        for (const ref of refs) {
          if (/^(?:https?:|mailto:|#|data:)/i.test(ref)) continue;
          const clean = ref.split(/[?#]/)[0];
          const resolved = path.resolve(dir, clean);
          assert.ok(fs.existsSync(resolved), `${file} references missing local file: ${ref} (${resolved})`);
        }
      });
    });
  }

  it("generated JS markup contains no inline HTML on*=\"...\" event attributes", () => {
    for (const file of ["js/captcha.js", "js/ads.js", "js/profile-render.js", "js/main.js"]) {
      assert.doesNotMatch(read(file), /\s+on[a-z]+\s*=\s*["']/i, `inline HTML event attribute found in ${file}`);
    }
  });
});

describe("script order, neutral filenames, and page invariants", () => {
  it("index.html uses neutral filenames for non-ad shell assets (never adblock/banner/tracker)", () => {
    const html = read("index.html");
    const refs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/gi)].map((m) => m[1]);
    for (const ref of refs) {
      if (/^https?:/i.test(ref)) continue;
      assert.doesNotMatch(ref, /adblock|banner|promo|tracker|sponsor/i, `adblock-risky filename: ${ref}`);
    }
    assert.ok(refs.includes("css/home.css"));
    assert.ok(refs.includes("js/home-player.js"));
    assert.ok(refs.includes("js/home-trail-core.js"));
    assert.ok(refs.includes("js/home-trail.js"));
  });

  it("loads i18n-core.js -> i18n.js -> page dictionary before page runtime on every main page", () => {
    const expected = [
      ["index.html", ["js/i18n-core.js", "js/i18n.js", "js/i18n/home.js", "js/home-player.js", "js/home-trail-core.js", "js/home-trail.js"]],
      ["html/captcha.html", ["../js/i18n-core.js", "../js/i18n.js", "../js/i18n/captcha.js", "../js/captcha-core.js", "../js/captcha.js"]],
      ["html/profile.html", ["../js/profile-boot.js", "../js/i18n-core.js", "../js/i18n.js", "../js/i18n/profile.js", "../js/data.js", "../js/profile-render.js", "../js/main.js"]],
    ];
    for (const [file, order] of expected) {
      const scripts = [...read(file).matchAll(/<script\b[^>]*src="([^"]+)"/gi)].map((m) => m[1]);
      let prev = -1;
      for (const s of order) {
        const idx = scripts.indexOf(s);
        assert.ok(idx > prev, `${file}: expected ${s} after index ${prev}, got ${idx}`);
        prev = idx;
      }
    }
  });

  it("profile-boot.js is synchronous in <head> (no defer/async) to enforce the captcha gate before paint", () => {
    const head = read("html/profile.html").match(/<head>([\s\S]*?)<\/head>/i)[1];
    const match = head.match(/<script\b[^>]*src="\.\.\/js\/profile-boot\.js"[^>]*>/i);
    assert.ok(match, "profile-boot.js must live in <head>");
    assert.doesNotMatch(match[0], /\b(?:defer|async)\b/i);
  });

  it("language switcher (#lang-select) exists ONLY in html/profile.html with translate='no' options", () => {
    assert.doesNotMatch(read("index.html"), /id="lang-select"/);
    assert.doesNotMatch(read("html/captcha.html"), /id="lang-select"/);
    const profile = read("html/profile.html");
    assert.match(profile, /id="lang-select"/);
    for (const lang of ["en", "vi", "fr", "zh", "pt"]) {
      assert.match(profile, new RegExp(`<option value="${lang}" translate="no">`));
    }
  });
});
