# AGENTS.md

Instructions for AI coding agents (Codex, Claude Code, Gemini CLI, Copilot, …) working on this repo.
`CLAUDE.md` and `GEMINI.md` point here; this file is the single source of truth.

## What this is

A static GitHub Pages site (`wikiepeidia.github.io`). No build step, no framework, no bundler: plain HTML, CSS and JS
served as-is with strict separation (zero inline `<style>`, zero inline `<script>`, zero inline `on*` handlers, zero inline `style=` attributes across all HTML files). Push to `main` and it is live.

| Page | Files | What it is |
| --- | --- | --- |
| Homepage | `index.html`, `css/home.css`, `css/ads.css`, `js/home-player.js`, `js/home-trail-core.js`, `js/home-trail.js`, `js/ads-core.js`, `js/ads.js`, `assets/ads*.json`, `js/visits-core.js`, `js/visits.js` | A copy of the 2020 Wix rickroll site, a wall of parody ads, and a live visitor counter |
| rickCAPTCHA | `html/captcha.html`, `css/captcha.css`, `js/captcha-core.js`, `js/captcha.js` | Five joke "prove you're human" games between the homepage and the profile |
| Profile | `html/profile.html`, `css/style.css`, `js/profile-boot.js`, `js/data.js`, `js/profile-render.js`, `js/main.js` | The real profile, mirrored from the GitHub profile README |
| `/html/` | `html/index.html`, `js/redirect.js` | Redirects to the captcha |

Key behaviours you must not break:

- **Strict HTML separation & CSP readiness.** Keep HTML files pure markup — no inline `<style>`, no inline `<script>`,
  no inline `on*=` attributes, and no inline `style=` attributes. Pure logic lives in dual-exported `*-core.js` /
  `profile-render.js` modules (`module.exports` for Node unit tests, `globalThis.*` for browsers). Keep non-ad homepage
  shell filenames neutral (`css/home.css`, `js/home-player.js`, `js/home-trail*.js`) so ad blockers never kill `#pro-note`
  or `#scroll-trail`. Enforced by `tests/unit/html-hygiene.test.js` and `tests/browser/csp.spec.js`.
- **Captcha gate.** `js/profile-boot.js` runs synchronously in `<head>` of `html/profile.html` before first paint.
  Opening `html/profile.html` directly redirects to the captcha. Finishing all 5 games sets
  `localStorage.human = "1"` (in for good). "I'm boring, just let me in" only sets a one-visit
  `sessionStorage["let-in-once"]` ticket (tracked via `window.__oneVisit`). Storage blocked → the profile just opens (no redirect loop).
- **Visitor counter** (`js/visits-core.js`, `js/visits.js`): Abacus (`abacus.jasoncameron.dev`). Only the real host `wikiepeidia.github.io`
  calls `/hit` (adds a visit); everywhere else (local copies, tests) calls `/get`. After the first read it opens the
  `/stream` server-sent events feed, so the number rolls up live. If the service fails, the counter stays hidden.
- **Parody ads** (`js/ads-core.js`, `js/ads.js`, `css/ads.css`) are clearly labelled, sell nothing, collect nothing and
  never link anywhere except the rickroll video (`"rick": true`) or one of wikiepeidia's own places (`"go": "<key>"`,
  keys and URLs in the `GO` list in `js/ads-core.js`: the YouTube channels, the profile's videos, Scratch, Roblox, the
  README rank / pet leaderboard / detailed stats pages and the old Wix sites, `"wix"` being the 2020 original). URLs live
  only in `GO`, never in the ad files; tests enforce this and ban scammy wording. When an ad blocker hides or removes the
  ads, `#pro-note` shows and `.far-long` / `#scroll-trail` (`js/home-trail.js`) keep the full scroll-joke distance between
  the four "keep scrolling..." notes while marking opacity-hidden slots `inert`.
- **Profile content** lives in `js/data.js` (rendered via `js/profile-render.js` and `js/main.js`) and mirrors
  https://github.com/wikiepeidia/wikiepeidia (README.md). When syncing, keep the README's grouping; crossed-out icons
  there are `"rare"` items here.

> [!IMPORTANT]
> **The README is the only source for `tools`, `socials` and `games.groups`. Invent nothing.**
> Copy every group, item, link and icon URL exactly as the README has them, in the same order. Don't add a tool,
> language, OS, social or game the README doesn't list (no "obvious" extras like C, Linux, Vim or MySQL), don't
> swap an icon for one you like better, and don't drop items. If the README changes, regenerate these lists from it;
> don't hand-merge. The `@live` test in `tests/browser/profile.spec.js` fetches the README and fails on any difference.
> Group names and worded item names (flag `"say"`) are translated: add them to `js/i18n/profile.js` in vi, fr, zh and pt.

## Languages: English, Vietnamese, French, Chinese, Portuguese (every change, every time)

The site speaks **English (en), Vietnamese (vi), French (fr), Simplified Chinese (zh) and Portuguese — Portugal (pt)**.
By default (`Auto`), the language comes from the browser's own settings (`navigator.languages`: the first of
en/vi/fr/zh/pt the visitor lists wins, anything else gets English). Visitors can override this site-wide from the
language switcher (`#lang-select`) in `html/profile.html`, persisted strictly under `"wikiepeidia-site-lang"` (never
generic `"lang"`/`"language"`/`"locale"`, and never touching `"wikiepeidia-rank-lang"` used by the
`wikiepeidia/wikiepeidia` sub-app on the same origin). **Keep the switcher only on `html/profile.html` — don't add one
to `/` or `html/captcha.html`.** Switching languages on `html/profile.html` preserves a visitor's one-visit
`let-in-once` ticket so they are never bounced back to `captcha.html`.

**Any user-facing text you add or change must exist in all five languages in the same change.** That includes
visible text, `aria-label`, `title`, `alt`, `<title>`, hint/error messages built in JS, and button labels that JS
changes later. Names stay as they are (tool names, repo names, "Rick Astley", "rickroll", "wikiepeidia").

How it works (`js/i18n-core.js`, `js/i18n.js`):

- English is the text already written in the HTML or as the fallback in JS. vi/fr/zh/pt live in one dictionary file
  per page: `js/i18n/home.js`, `js/i18n/captcha.js`, `js/i18n/profile.js`. Each guards `typeof I18N !== "undefined"`
  (so a dropped `js/i18n.js` on a flaky network never throws), then calls `I18N.add(...)` and `I18N.apply()`.
- Static text in HTML: add an attribute and the English text stays in place:
  - `data-i18n="key"` → replaces the element's text
  - `data-i18n-html="key"` → replaces its inner HTML (only for our own markup, e.g. `<b>`, `<em>`)
  - `data-i18n-attr="aria-label:key;title:key2"` → replaces attributes
- Text made in JS: `I18N.t("key", "English text", { n: 3 })` (with a defensive fallback when `window.I18N` is missing).
  `{n}`-style placeholders must appear in every language. A value may also be an array (e.g. a list of random jokes);
  keep the same length in every language.
- The parody ads: `assets/ads.json` is English; `assets/ads.vi.json`, `ads.fr.json`, `ads.zh.json`, `ads.pt.json` are
  the same ads (same ids, order, `style`, `img`, `emoji`, `rick`, `go`, `meme`, and `says` kept in English) with
  translated `brand/headline/body/cta/punch`. Add, remove or edit an ad in **all five files**. Limits: headline ≤ 70,
  body ≤ 110, cta ≤ 24 characters.
- Script order on each page: `js/i18n-core.js`, `js/i18n.js`, then the page's dictionary, then the page's own scripts.

Checklist for every new string:

1. Write the English in the HTML (with a `data-i18n*` attribute) or in JS (`I18N.t("key", "English")`).
2. Add the key to the page's `js/i18n/<page>.js` under **vi, fr, zh and pt**. Keep the same keys in all four.
3. Check the text fits: French is the longest, Chinese the shortest. Phones must not scroll sideways.
4. Run `npm run test:unit && npx playwright test tests/browser/i18n.spec.js`. It fails on any key missing in any
   language, on placeholder mismatches, on untranslated text found at runtime (`I18N.missing`), and on WCAG problems in
   each language.

To look at a language by hand, use a browser whose language is set to it, or in DevTools → Sensors → Locale.
Playwright tests set it with `navigator.languages` (see `speak()` in `tests/helpers.js`).

## Tests

```sh
npm install
npx playwright install chromium
npm test                                          # unit + browser + stress offline (starts tests/server.js on 127.0.0.1:4173)
npm run test:unit                                 # sub-second Node unit suite (tests/unit/*.test.js)
npm run test:browser                              # Playwright browser E2E suite (tests/browser/*.spec.js)
npm run test:stress                               # Playwright adblock & flaky-network stress suite (tests/stress/*.spec.js)
npm run test:live                                 # live YouTube embed & GitHub README parity checks (@live)
npx playwright test tests/browser/i18n.spec.js    # just the browser translations
```

- Layered 3-tier layout:
  - `tests/unit/`: fast `node --test` suites (`html-hygiene`, `i18n-core`, `ads-core`, `home-trail-core`, `captcha-core`,
    `profile-data-render`, `visits-core`, `server`).
  - `tests/browser/`: Playwright E2E specs (`index`, `ads`, `visits`, `captcha`, `profile`, `back-forward`, `a11y`, `i18n`, `csp`).
  - `tests/stress/`: Playwright stress specs (`adblock`, `network`).
  - Shared Playwright helpers live in `tests/helpers.js`; static server lives in `tests/server.js`.
- Tests never depend on the internet: third-party calls (YouTube, Wix video, image APIs, the counter, Scratch) are
  routed/aborted. Use `letIn(page)` to open the profile without playing the captcha.
- The default test locale is `en-US` (`playwright.config.js`), so English-text assertions keep working.
- Every new feature gets unit + browser/stress tests, including edge cases (blocked network, phone/touch, keyboard,
  reduced motion, dark mode, strict CSP) and its translations.

## Conventions

- Accessibility is not optional: WCAG 2.2 AA in light and dark mode, 44 px touch targets on phones, keyboard use,
  `prefers-reduced-motion` respected.
- Dark mode follows the system (`prefers-color-scheme`); no toggle.
- Small, plain code; comment the *why*. No new dependencies for things a few lines can do.
- Git: `main` is the deployed branch (`wikiepeidia.github.io` serves from it). `assets/rickroll-original.mp4` (260 MB) is git-ignored on
  purpose; the site uses the smaller `assets/rickroll.mp4`. Never commit secrets. Line endings: the repo mixes CRLF and
  LF; keep each file's existing style.

## Branch & Pull Request Workflow

When adding features or non-trivial fixes in this repository (and the user asks to commit/ship), prefer creating a topic branch and opening a Pull Request into `main` (via `gh pr create`) rather than pushing directly to `main`, unless the user explicitly asks for a direct push to `main`. Run `npm test` before opening the PR.
