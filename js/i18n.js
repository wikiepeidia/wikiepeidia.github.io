// Translations runtime. Defaults to "auto" (navigator.languages): the first of English, Vietnamese, French, Chinese or
// Portuguese the visitor lists wins; anything else gets English. Visitors can override this site-wide from the
// language switcher in html/profile.html, saved strictly under "wikiepeidia-site-lang" (isolated from the
// wikiepeidia/wikiepeidia sub-app's "wikiepeidia-rank-lang" on the same github.io origin).
// English is the text already in the HTML/JS; the other languages live in js/i18n/<page>.js and assets/ads.<lang>.json.
// Mark text with data-i18n="key" (text), data-i18n-html="key" (our own markup) or data-i18n-attr="aria-label:key;title:key2".
(() => {
  const core = globalThis.I18N_CORE || (() => {
    const KEY = "wikiepeidia-site-lang";
    const LANGS = ["en", "vi", "fr", "zh", "pt"];
    const HTML_LANG = { zh: "zh-Hans", pt: "pt-PT" };
    const normalizeChoice = (raw) => (LANGS.includes(raw) ? raw : "auto");
    const readChoiceFrom = (s, l) => {
      let v = null;
      try { v = s?.getItem(KEY) ?? null; } catch {}
      if (v === "auto" || LANGS.includes(v)) return v;
      try { v = l?.getItem(KEY) ?? null; } catch {}
      return LANGS.includes(v) ? v : "auto";
    };
    const pickBrowserLang = (langs, fb = "en") =>
      (langs?.length ? langs : [fb || "en"]).map((x) => String(x).toLowerCase().split("-")[0]).find((x) => LANGS.includes(x)) || "en";
    const resolveLang = (c, langs, fb) => (c === "auto" ? pickBrowserLang(langs, fb) : (LANGS.includes(c) ? c : "en"));
    const htmlLangFor = (l) => HTML_LANG[l] || l;
    const fill = (s, vars) => (vars && typeof s === "string" ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s);
    return { KEY, LANGS, normalizeChoice, readChoiceFrom, resolveLang, htmlLangFor, fill };
  })();

  const { KEY, normalizeChoice, readChoiceFrom, resolveLang, htmlLangFor, fill } = core;
  const readChoice = () => {
    let ss = null, ls = null;
    try { ss = sessionStorage; } catch {}
    try { ls = localStorage; } catch {}
    return readChoiceFrom(ss, ls);
  };

  const choice = readChoice();
  const lang = resolveLang(choice, navigator.languages, navigator.language);
  document.documentElement.lang = htmlLangFor(lang);

  const dict = {}, missing = new Set(); // missing: keys asked for that this language lacks (tests check it stays empty)
  const has = (key) => key in dict || (lang !== "en" && missing.add(key) && false);
  const t = (key, en, vars) => fill(has(key) ? dict[key] : en, vars);
  const apply = (root = document) => {
    if (lang === "en") return;
    const skip = (el) => Boolean(el.closest('[translate="no"]'));
    root.querySelectorAll("[data-i18n]").forEach((el) => { if (!skip(el) && has(el.dataset.i18n)) el.textContent = dict[el.dataset.i18n]; });
    root.querySelectorAll("[data-i18n-html]").forEach((el) => { if (!skip(el) && has(el.dataset.i18nHtml)) el.innerHTML = dict[el.dataset.i18nHtml]; });
    root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      if (skip(el)) return;
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":").map((s) => s.trim());
        if (has(key)) el.setAttribute(attr, dict[key]);
      });
    });
  };
  // each page's dictionary file calls add({ vi: {...}, fr: {...}, zh: {...}, pt: {...} }); only this visitor's language is kept
  const add = (all) => Object.assign(dict, all[lang]);

  // Keep a one-visit "I'm boring" ticket alive across a language-switch reload on html/profile.html
  // (only when THIS document was admitted via let-in-once, never minting a ticket after a durable pass was cleared).
  const keepProfileTicket = () => {
    if (!location.pathname.endsWith("/profile.html") || !window.__oneVisit) return;
    let human = false;
    try { human = localStorage.getItem("human") === "1"; } catch {}
    if (!human) try { sessionStorage.setItem("let-in-once", "1"); } catch {}
  };

  const setLanguage = (next) => {
    const norm = normalizeChoice(next);
    if (norm === "auto") {
      let clearedLocal = false, stillInLocal = false;
      try { localStorage.removeItem(KEY); clearedLocal = true; } catch {}
      if (!clearedLocal) try { stillInLocal = localStorage.getItem(KEY) !== null; } catch {}
      if (stillInLocal) {
        // localStorage rejected removeItem while keeping an old value: shadow it with "auto" in sessionStorage
        try { sessionStorage.setItem(KEY, "auto"); } catch {}
      } else {
        try { sessionStorage.removeItem(KEY); } catch {}
      }
    } else {
      let savedLocal = false;
      try { localStorage.setItem(KEY, norm); savedLocal = true; } catch {}
      if (savedLocal) {
        try { sessionStorage.removeItem(KEY); } catch {}
      } else {
        try { sessionStorage.setItem(KEY, norm); } catch {}
      }
    }
    if (norm === choice) return;
    keepProfileTicket();
    location.reload();
  };

  // Read-only sync for cross-tab storage events and bfcache restores: never writes stale event values back to storage.
  const syncLanguage = () => {
    if (readChoice() === choice) return;
    keepProfileTicket();
    location.reload();
  };

  // If the visitor switched languages on profile.html and pressed Back into a bfcache-restored page, reload cleanly.
  addEventListener("pageshow", (e) => {
    if (e.persisted) syncLanguage();
  });

  window.I18N = { KEY, lang, choice, setLanguage, syncLanguage, t, apply, add, missing };
})();
