// Translations. Defaults to "auto" (navigator.languages): the first of English, Vietnamese, French, Chinese or
// Portuguese the visitor lists wins; anything else gets English. Visitors can override this site-wide from the
// language switcher in html/profile.html, saved strictly under "wikiepeidia-site-lang" (isolated from the
// wikiepeidia/wikiepeidia sub-app's "wikiepeidia-rank-lang" on the same github.io origin).
// English is the text already in the HTML/JS; the other languages live in js/i18n/<page>.js and assets/ads.<lang>.json.
// Mark text with data-i18n="key" (text), data-i18n-html="key" (our own markup) or data-i18n-attr="aria-label:key;title:key2".
(() => {
  const KEY = "wikiepeidia-site-lang";
  const LANGS = ["en", "vi", "fr", "zh", "pt"];
  const readChoice = () => {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch {}
    if (!saved) try { saved = sessionStorage.getItem(KEY); } catch {}
    return LANGS.includes(saved) ? saved : "auto";
  };
  const browserLang = () => (navigator.languages?.length ? navigator.languages : [navigator.language || "en"])
    .map((l) => String(l).toLowerCase().split("-")[0])
    .find((l) => LANGS.includes(l)) || "en";

  const choice = readChoice();
  const lang = choice === "auto" ? browserLang() : choice;
  document.documentElement.lang = { zh: "zh-Hans", pt: "pt-PT" }[lang] || lang;

  const dict = {}, missing = new Set(); // missing: keys asked for that this language lacks (tests check it stays empty)
  const has = (key) => key in dict || (lang !== "en" && missing.add(key) && false);
  const fill = (s, vars) => (vars && typeof s === "string" ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s);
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
  // so visitors aren't bounced back to captcha.html just for picking a language.
  const keepProfileTicket = () => {
    if (!location.pathname.endsWith("/profile.html")) return;
    let human = false;
    try { human = localStorage.getItem("human") === "1"; } catch {}
    if (!human) try { sessionStorage.setItem("let-in-once", "1"); } catch {}
  };

  const setLanguage = (next) => {
    const norm = LANGS.includes(next) ? next : "auto";
    if (norm === "auto") {
      try { localStorage.removeItem(KEY); } catch {}
      try { sessionStorage.removeItem(KEY); } catch {}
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

  // If the visitor switched languages on profile.html and pressed Back into a bfcache-restored page, reload cleanly.
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    if (readChoice() !== choice) {
      keepProfileTicket();
      location.reload();
    }
  });

  window.I18N = { KEY, lang, choice, setLanguage, t, apply, add, missing };
})();
