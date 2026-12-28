// Global visitor counter runtime. Abacus (abacus.jasoncameron.dev) keeps one shared number for everyone;
// every page load on wikiepeidia.github.io adds one, and live SSE updates roll the odometer forwards in place.
(() => {
  const box = document.getElementById("visits");
  if (!box) return;
  const odo = box.querySelector(".odo"), text = box.querySelector(".sr");
  const core = globalThis.VISITS_CORE || {
    STRIP: '<span class="odo-d"><span class="odo-s">0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9</span></span>',
    isValidCount: (v) => Number.isSafeInteger(v) && v >= 0,
    endpointFor: (h) => `https://abacus.jasoncameron.dev/${h === "wikiepeidia.github.io" ? "hit" : "get"}/wikiepeidia-github-io/visits`,
    streamUrl: () => "https://abacus.jasoncameron.dev/stream/wikiepeidia-github-io/visits",
    padDigits: (v) => [...String(v).padStart(6, "0")],
    drumTransition: (d, was, i, opening) => ({
      resetTo: Number(was) >= 10 && Number(d) < Number(was) - 10 ? Number(was) - 10 : null,
      targetRow: 10 + Number(d),
      duration: opening ? `${(1.2 + i * 0.2).toFixed(1)}s` : "0.8s",
    }),
  };
  const { STRIP, isValidCount, endpointFor, streamUrl, padDigits, drumTransition } = core;
  const t = (key, en, vars) => (window.I18N?.t ? window.I18N.t(key, en, vars)
    : (vars ? en.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : en));
  const lang = () => window.I18N?.lang || "en";

  const first = endpointFor(location.hostname);
  let value = -1, inView = false;

  const draw = () => {
    const digits = padDigits(value);
    if (odo.children.length !== digits.length) odo.innerHTML = STRIP.repeat(digits.length); // a new digit: start from 0
    // the site went up on 31 August 2020 at 11:56 AM
    text.textContent = t("visits.sr", "How many people got rickrolled since 31/8/2020, 11:56 AM: {n}", { n: value.toLocaleString(lang()) });
    if (!inView) return; // it rolls once people can see it
    const opening = !box.hasAttribute("data-rolled");
    void odo.offsetWidth; // let the browser see the old position, so it animates to the new one
    odo.querySelectorAll(".odo-s").forEach((s, i) => {
      const { resetTo, targetRow, duration } = drumTransition(digits[i], s.style.getPropertyValue("--n"), i, opening);
      if (resetTo !== null) {
        s.style.transition = "none";
        s.style.setProperty("--n", resetTo);
        void s.offsetWidth;
        s.style.transition = "";
      }
      s.style.setProperty("--n", targetRow);
      s.style.setProperty("--t", duration); // opening spin: right-hand digits spin longest
    });
    box.dataset.rolled = "";
  };
  const show = (v) => { if (isValidCount(v) && v > value) { value = v; draw(); } };

  const stop = new AbortController();
  setTimeout(() => stop.abort(), 6000);
  fetch(first, { signal: stop.signal, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(({ value: v }) => {
      if (!isValidCount(v)) throw v;
      show(v);
      box.hidden = false;
      new IntersectionObserver((seen, io) => {
        if (seen.some((e) => e.isIntersecting)) { io.disconnect(); inView = true; draw(); }
      }).observe(odo);
      // live: every visit anyone makes from now on rolls the number up (the browser reconnects by itself if it drops)
      new EventSource(streamUrl()).onmessage = (e) => { try { show(JSON.parse(e.data).value); } catch {} };
    })
    .catch(() => {}); // counter service down or blocked: the page just has no counter
})();
