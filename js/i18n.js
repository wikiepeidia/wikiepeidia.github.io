// Translations. The language comes from the browser's own settings (navigator.languages): the first of
// English, Vietnamese, French, Chinese or Portuguese the visitor lists wins; anything else gets English. No switch on the page.
// English is the text already in the HTML/JS; the other languages live in js/i18n/<page>.js and assets/ads.<lang>.json.
// Mark text with data-i18n="key" (text), data-i18n-html="key" (our own markup) or data-i18n-attr="aria-label:key;title:key2".
(() => {
  const LANGS = ["en", "vi", "fr", "zh", "pt"];
  const lang = (navigator.languages?.length ? navigator.languages : [navigator.language || "en"])
    .map((l) => String(l).toLowerCase().split("-")[0])
    .find((l) => LANGS.includes(l)) || "en";
  document.documentElement.lang = { zh: "zh-Hans", pt: "pt-PT" }[lang] || lang;

  const dict = {}, missing = new Set(); // missing: keys asked for that this language lacks (tests check it stays empty)
  const has = (key) => key in dict || (lang !== "en" && missing.add(key) && false);
  const fill = (s, vars) => (vars && typeof s === "string" ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s);
  const t = (key, en, vars) => fill(has(key) ? dict[key] : en, vars);
  const apply = (root = document) => {
    if (lang === "en") return;
    root.querySelectorAll("[data-i18n]").forEach((el) => { if (has(el.dataset.i18n)) el.textContent = dict[el.dataset.i18n]; });
    root.querySelectorAll("[data-i18n-html]").forEach((el) => { if (has(el.dataset.i18nHtml)) el.innerHTML = dict[el.dataset.i18nHtml]; });
    root.querySelectorAll("[data-i18n-attr]").forEach((el) => el.dataset.i18nAttr.split(";").forEach((pair) => {
      const [attr, key] = pair.split(":").map((s) => s.trim());
      if (has(key)) el.setAttribute(attr, dict[key]);
    }));
  };
  // each page's dictionary file calls add({ vi: {...}, fr: {...}, zh: {...} }); only this visitor's language is kept
  const add = (all) => Object.assign(dict, all[lang]);

  window.I18N = { lang, t, apply, add, missing };
})();
