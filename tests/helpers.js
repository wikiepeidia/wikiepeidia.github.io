// Shared test helpers.
const path = require("path");
const { devices } = require("@playwright/test");

const WIX_VIDEO = /video\.wixstatic\.com/;
const YT_EMBED = /youtube\.com\/embed\//;
const YT_ANY = /youtube\.com|ytimg\.com|googlevideo\.com|ggpht\.com/;
// the random-picture APIs the parody ads use (js/ads.js)
const AD_APIS = /cataas\.com|dog\.ceo|randomfox\.ca|random-d\.uk|picsum\.photos|meme-api\.com|redd\.it|imgflip\.com|memegen\.link|http\.cat|http\.dog|ytimg\.com/;
// the global visitor counter (js/visits.js)
const COUNTER = /abacus\.jasoncameron\.dev/;
const TINY = path.join(__dirname, "fixtures", "tiny.mp4"); // 3 s test clip standing in for the 40 MB rickroll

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

const rick = (page) => page.locator("#rick");
const isPlaying = (loc) => loc.evaluate((el) => !el.paused);
const isMuted = (loc) => loc.evaluate((el) => el.muted);

// Act as if this browser already finished the rickCAPTCHA, so html/profile.html opens instead of redirecting.
// (try: init scripts also run in sandboxed/blocked iframes, where storage throws.)
const letIn = (page) => page.addInitScript(() => { try { localStorage.setItem("human", "1"); } catch {} });

// A phone (touch, small screen, mobile user agent) that can run in the default Chromium worker.
const { defaultBrowserType, ...PHONE } = devices["Pixel 7"];

module.exports = { AD_APIS, COUNTER, letIn, WIX_VIDEO, YT_EMBED, YT_ANY, TINY, PHONE, fakeYouTube, recordYouTube, rick, isPlaying, isMuted };
