// Shared Playwright test helpers, network isolation, i18n dictionary loader and WCAG 2.2 AA runner.
const fs = require("fs");
const path = require("path");
const { devices } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const ROOT = path.join(__dirname, "..");
const WIX_VIDEO = /video\.wixstatic\.com/;
const YT_EMBED = /youtube\.com\/embed\//;
const YT_ANY = /youtube\.com|ytimg\.com|googlevideo\.com|ggpht\.com/;
// the random-picture APIs the parody ads use (js/ads.js)
const AD_APIS = /cataas\.com|dog\.ceo|randomfox\.ca|random-d\.uk|picsum\.photos|meme-api\.com|redd\.it|imgflip\.com|memegen\.link|http\.cat|http\.dog|ytimg\.com/;
// the global visitor counter (js/visits.js)
const COUNTER = /abacus\.jasoncameron\.dev/;
const TINY = path.join(__dirname, "fixtures", "tiny.mp4"); // 3 s test clip standing in for the 40 MB rickroll
const PIXEL = path.join(__dirname, "fixtures", "pixel.png");

const isLocal = (input) => {
  const host = typeof input === "string" ? new URL(input).hostname : input.hostname;
  return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";
};

// Block every third-party host by default so tests never wait on Google Fonts, Wix CDN, GitHub, Vercel, etc.
// Specific routes registered AFTER this call override it (Playwright matches routes LIFO).
const offlineOutside = (page, errorCode = "blockedbyclient") =>
  page.route((url) => !isLocal(url), (r) => r.abort(errorCode));

// Collect uncaught JS errors so every test can assert the page never crashed.
const watchErrors = (page) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
};

// Set the browser's language list (Playwright's `locale` only sets one).
const speak = (page, languages) => page.addInitScript((langs) => {
  Object.defineProperty(navigator, "languages", { get: () => langs });
  Object.defineProperty(navigator, "language", { get: () => langs[0] });
}, languages);

// Load page translation dictionaries the same way the browser does (cached per file list).
const dictCache = new Map();
const loadDictionaries = (names = ["home", "captcha", "profile"]) => {
  const key = names.join(",");
  if (dictCache.has(key)) return dictCache.get(key);
  const out = {};
  const I18N = { add: (all) => { for (const l in all) Object.assign((out[l] ||= {}), all[l]); }, apply() {} };
  for (const f of names) new Function("I18N", fs.readFileSync(path.join(ROOT, `js/i18n/${f}.js`), "utf8"))(I18N);
  dictCache.set(key, out);
  return out;
};

// A fake YouTube player page. It answers the page's hello with `reply` and echoes every command it gets back
// to the parent as {event: "echo", func}, so tests can see what the page told YouTube to do.
const fakePlayer = (reply) => `<script>
  addEventListener("message", (e) => {
    const msg = JSON.parse(e.data);
    parent.postMessage(JSON.stringify(msg.event === "command" ? { event: "echo", func: msg.func } : ${JSON.stringify(reply)}), "*");
  });
</script>`;
const fakeYouTube = (page, reply = { event: "onReady" }) =>
  page.route(YT_EMBED, (r) => r.fulfill({ contentType: "text/html", body: fakePlayer(reply) }));

// Record what the YouTube player said (runs before the page's own scripts).
const recordYouTube = (page) => page.addInitScript(() => {
  window.ytEvents = [];
  addEventListener("message", (e) => {
    if (e.origin === "https://www.youtube.com") try { ytEvents.push(JSON.parse(e.data)); } catch {}
  });
});

// Standard offline homepage setup: blocks all third-party origins, serves tiny.mp4 for rickroll.mp4,
// and optionally wires a fake YouTube player and/or visitor counter response.
const setupHome = async (page, { youtube = { event: "onReady" }, counter = null, tiny = true } = {}) => {
  await offlineOutside(page);
  if (tiny) await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
  if (youtube !== false) await fakeYouTube(page, youtube);
  if (counter !== null) {
    await page.route(COUNTER, (r) =>
      r.request().url().includes("/stream/") ? r.abort() : r.fulfill({ json: { value: counter } })
    );
  }
};

// Scroll top to bottom (instantly, bypassing `scroll-behavior: smooth`) so every IntersectionObserver reveals, then back to top.
const revealAll = async (page) => {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(innerHeight * 0.6));
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      scrollTo({ top: y, behavior: "instant" });
      await frame();
    }
    scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    await frame();
    scrollTo({ top: 0, behavior: "instant" });
    await frame();
  });
};

// Run axe-core WCAG 2.2 AA audit (excluding third-party iframes) and return readable violation summaries.
const checkA11y = async (page, { include } = {}) => {
  let builder = new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude("iframe");
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
};

const rick = (page) => page.locator("#rick");
const isPlaying = (loc) => loc.evaluate((el) => !el.paused);
const isMuted = (loc) => loc.evaluate((el) => el.muted);

// Act as if this browser already finished the rickCAPTCHA, so html/profile.html opens instead of redirecting.
// (try: init scripts also run in sandboxed/blocked iframes, where storage throws.)
const letIn = (page) => page.addInitScript(() => { try { localStorage.setItem("human", "1"); } catch {} });

// A phone (touch, small screen, mobile user agent) that can run in the default Chromium worker.
const { defaultBrowserType, ...PHONE } = devices["Pixel 7"];

module.exports = {
  ROOT, AD_APIS, COUNTER, WIX_VIDEO, YT_EMBED, YT_ANY, TINY, PIXEL, PHONE,
  isLocal, offlineOutside, watchErrors, speak, loadDictionaries,
  fakeYouTube, recordYouTube, setupHome, revealAll, checkA11y,
  letIn, rick, isPlaying, isMuted,
};
