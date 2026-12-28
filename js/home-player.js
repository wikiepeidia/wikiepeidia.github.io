// Homepage rickroll video + YouTube embed fallback, sound toggle, unmute-on-first-interaction, and bfcache restore.
(() => {
  const v = document.getElementById("rick");
  const btn = document.getElementById("sound");
  let yt = document.getElementById("yt"); // becomes a <video> if YouTube is blocked
  if (!v || !btn || !yt) return;

  const YT = "https://www.youtube.com";
  const t = (key, en, vars) => (window.I18N?.t ? window.I18N.t(key, en, vars) : en);
  const ytSend = (msg) => yt.tagName === "IFRAME" && yt.contentWindow?.postMessage(JSON.stringify(msg), YT);
  const ytCmd = (func) => ytSend({ event: "command", func, args: [] });

  const show = () => {
    btn.textContent = v.muted ? "🔇" : "🔊";
    btn.setAttribute("aria-label", v.muted ? t("home.soundOn", "Turn sound on") : t("home.soundOff", "Turn sound off"));
  };
  btn.onclick = () => { v.muted = !v.muted; show(); };

  // Play, and if the browser refuses sound right now, keep the rickroll going muted instead of stopping.
  const resume = (el) => el.play().catch(() => { el.muted = true; show(); return el.play().catch(() => {}); });

  // Browsers only allow muted autoplay, so the first click/tap/key anywhere turns both sounds on.
  // Must be click, not pointerdown: phones only count a tap as "the user did something" once the finger lifts,
  // and unmuting before that makes mobile Chrome pause the video.
  const FIRST = ["click", "keydown"];
  const unmute = (e) => {
    FIRST.forEach((ev) => removeEventListener(ev, unmute, true));
    if (e.target === btn) return; // they picked the sound themselves, leave it alone
    if (yt.tagName === "VIDEO") { yt.muted = false; resume(yt); } else { ytCmd("unMute"); ytCmd("playVideo"); }
    v.muted = false; resume(v); show();
  };
  FIRST.forEach((ev) => addEventListener(ev, unmute, true));

  // The background video must never stay paused (a stray tap, the OS, low-power mode): start it again.
  v.addEventListener("pause", () => { if (!document.hidden) resume(v); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) resume(v); });

  // YouTube blocked (company/school network, a proxy block page) or the embed errors out:
  // the player never answers us, so swap in the same rickroll from our own copy.
  let ytAlive = false;
  const fallback = () => {
    if (yt.tagName !== "IFRAME") return;
    const f = v.cloneNode(true);
    f.id = "yt"; f.className = "yt"; f.muted = v.muted;
    yt.replaceWith(f); yt = f;
    f.play().catch(() => {});
  };
  addEventListener("message", (e) => {
    if (e.origin !== YT) return;
    ytAlive = true;
    try { if (JSON.parse(e.data).event === "onError") fallback(); } catch {}
  });
  // the same handshake YouTube's own iframe API does: keep saying hello until the player replies
  const hello = setInterval(() => (ytAlive || yt.tagName !== "IFRAME"
    ? clearInterval(hello)
    : ytSend({ event: "listening", id: "yt", channel: "widget" })), 500);
  setTimeout(() => ytAlive || fallback(), 6000);

  // Back button. Two ways browsers bring this page back, and both left the rickroll stopped:
  // - from the back/forward cache, with every video paused;
  // - reloaded at the old scroll position (down by the button), where Chrome holds muted autoplay until the video is on screen.
  // So land back at the top, on the rickroll, and start everything again. (Troll feature: you have to scroll down again.)
  history.scrollRestoration = "manual";
  addEventListener("pageshow", (e) => {
    resume(v);
    if (!e.persisted) return;
    scrollTo(0, 0);
    if (yt.tagName === "VIDEO") resume(yt); else ytCmd("playVideo");
  });
})();
