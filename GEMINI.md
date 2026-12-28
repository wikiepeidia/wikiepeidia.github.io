# GEMINI.md

Everything about this repo (structure, the captcha gate, the live counter, tests, conventions) is in AGENTS.md:

@./AGENTS.md

The rule that's easiest to miss: **every user-facing string ships in English, Vietnamese, French, Chinese and Portuguese in the
same change** (`data-i18n*` attributes or `I18N.t()`, plus `js/i18n/<page>.js`; ads in all five `assets/ads*.json`).
Defaults to `Auto` (`navigator.languages`), with a site-wide language switcher only in `html/profile.html` (stored under `"wikiepeidia-site-lang"`). Run `npm run test:unit && npx playwright test tests/browser/i18n.spec.js`.

The profile's tools, socials and games come **only** from the GitHub profile README, copied exactly (names, links,
icons, order). Never invent or "fill in" items; the `@live` test in `tests/browser/profile.spec.js` checks it.
