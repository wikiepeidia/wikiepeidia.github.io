// Pure i18n selection, storage precedence, and placeholder formatting (browser + Node dual-export).
(() => {
  const KEY = "wikiepeidia-site-lang";
  const LANGS = ["en", "vi", "fr", "zh", "pt"];
  const HTML_LANG = { zh: "zh-Hans", pt: "pt-PT" };

  const normalizeChoice = (raw) => (LANGS.includes(raw) ? raw : "auto");

  // sessionStorage only holds a value when a localStorage write/remove failed, so check it first so a newer
  // session fallback wins over a stale value left behind in a read-only or quota-full localStorage.
  const readChoiceFrom = (sessionStore, localStore) => {
    let sess = null;
    try { sess = sessionStore?.getItem(KEY) ?? null; } catch {}
    if (sess === "auto") return "auto";
    if (LANGS.includes(sess)) return sess;
    let saved = null;
    try { saved = localStore?.getItem(KEY) ?? null; } catch {}
    return LANGS.includes(saved) ? saved : "auto";
  };

  const pickBrowserLang = (languages, fallbackLanguage = "en") => {
    const list = languages && languages.length ? languages : [fallbackLanguage || "en"];
    return list
      .map((l) => String(l).toLowerCase().split("-")[0])
      .find((l) => LANGS.includes(l)) || "en";
  };

  const resolveLang = (choice, languages, fallbackLanguage = "en") =>
    (choice === "auto" ? pickBrowserLang(languages, fallbackLanguage) : (LANGS.includes(choice) ? choice : "en"));

  const htmlLangFor = (lang) => HTML_LANG[lang] || lang;

  const fill = (template, vars) =>
    (vars && typeof template === "string"
      ? template.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
      : template);

  const createFallbackI18n = () => ({
    KEY, lang: "en", choice: "auto",
    setLanguage() {}, syncLanguage() {}, add() {}, apply() {},
    missing: new Set(),
    t: (_, en, vars) => fill(en, vars),
  });

  const api = {
    KEY, LANGS, HTML_LANG,
    normalizeChoice, readChoiceFrom, pickBrowserLang, resolveLang, htmlLangFor, fill, createFallbackI18n,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.I18N_CORE = api;
})();
