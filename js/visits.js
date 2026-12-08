// Global visitor counter. Abacus (abacus.jasoncameron.dev: free, no sign-up, open CORS) keeps one shared number
// for everyone; every page load on the real site adds one, refreshes included. The digits roll up like a car odometer,
// and keep rolling live while you watch: Abacus pushes every new visit down an open stream (server-sent events).
(() => {
  const box = document.getElementById("visits");
  if (!box) return;
  const odo = box.querySelector(".odo"), text = box.querySelector(".sr");
  const API = "https://abacus.jasoncameron.dev", KEY = "wikiepeidia-github-io/visits";
  // only real visits count: local copies and tests just read the number
  const first = `${API}/${location.hostname === "wikiepeidia.github.io" ? "hit" : "get"}/${KEY}`;
  // each digit is a strip 0-9 twice over, so it can spin a full turn before landing
  const STRIP = '<span class="odo-d"><span class="odo-s">0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9</span></span>';
  const ok = (v) => Number.isSafeInteger(v) && v >= 0;
  let value = -1, inView = false;

  const draw = () => {
    const digits = [...String(value).padStart(6, "0")];
    if (odo.children.length !== digits.length) odo.innerHTML = STRIP.repeat(digits.length); // a new digit: start from 0
    // the site went up on 31 August 2020 at 11:56 AM
    text.textContent = I18N.t("visits.sr", "How many people got rickrolled since 31/8/2020, 11:56 AM: {n}", { n: value.toLocaleString(I18N.lang) });
    if (!inView) return; // it rolls once people can see it
    const opening = !box.hasAttribute("data-rolled");
    void odo.offsetWidth; // let the browser see the old position, so it animates to the new one
    odo.querySelectorAll(".odo-s").forEach((s, i) => {
      const d = +digits[i], was = +s.style.getPropertyValue("--n");
      // always roll forwards, like a real odometer: 9 → 0 goes on to the next 0, not all the way back
      if (was >= 10 && d < was - 10) {
        s.style.transition = "none";
        s.style.setProperty("--n", was - 10);
        void s.offsetWidth;
        s.style.transition = "";
      }
      s.style.setProperty("--n", 10 + d);
      s.style.setProperty("--t", opening ? `${1.2 + i * 0.2}s` : "0.8s"); // opening spin: right-hand digits spin longest
    });
    box.dataset.rolled = "";
  };
  const show = (v) => { if (ok(v) && v > value) { value = v; draw(); } };

  const stop = new AbortController();
  setTimeout(() => stop.abort(), 6000);
  fetch(first, { signal: stop.signal, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(({ value: v }) => {
      if (!ok(v)) throw v;
      show(v);
      box.hidden = false;
      new IntersectionObserver((seen, io) => {
        if (seen.some((e) => e.isIntersecting)) { io.disconnect(); inView = true; draw(); }
      }).observe(odo);
      // live: every visit anyone makes from now on rolls the number up (the browser reconnects by itself if it drops)
      new EventSource(`${API}/stream/${KEY}`).onmessage = (e) => { try { show(JSON.parse(e.data).value); } catch {} };
    })
    .catch(() => {}); // counter service down or blocked: the page just has no counter
})();
