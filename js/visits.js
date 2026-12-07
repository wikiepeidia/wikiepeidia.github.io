// Global visitor counter. Abacus (abacus.jasoncameron.dev: free, no sign-up, open CORS) keeps one shared number
// for everyone; every page load on the real site adds one, refreshes included. The digits roll up like a car odometer.
(() => {
  const box = document.getElementById("visits");
  if (!box) return;
  const odo = box.querySelector(".odo"), text = box.querySelector(".sr");
  // only real visits count: local copies and tests just read the number
  const url = `https://abacus.jasoncameron.dev/${location.hostname === "wikiepeidia.github.io" ? "hit" : "get"}/wikiepeidia-github-io/visits`;
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 6000);

  fetch(url, { signal: stop.signal, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(({ value }) => {
      if (!Number.isSafeInteger(value) || value < 0) throw value;
      const digits = [...String(value).padStart(6, "0")];
      // each digit is a strip 0-9 twice over, so it can spin a full turn before landing
      odo.innerHTML = digits.map(() => '<span class="odo-d"><span class="odo-s">0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9</span></span>').join("");
      text.textContent = `How many people got rickrolled since 31/8/2020: ${value.toLocaleString("en")}`; // the site went up on 31 August 2020
      box.hidden = false;
      const roll = () => {
        void odo.offsetWidth; // start from 000000, so the browser animates the change
        odo.querySelectorAll(".odo-s").forEach((s, i) => {
          s.style.setProperty("--n", 10 + +digits[i]);
          s.style.setProperty("--t", `${1.2 + i * 0.2}s`); // right-hand digits spin longest, like a real gauge
        });
        box.dataset.rolled = "";
      };
      // roll when it comes into view, so people actually see it spin
      new IntersectionObserver((seen, io) => {
        if (seen.some((e) => e.isIntersecting)) { io.disconnect(); roll(); }
      }).observe(odo);
    })
    .catch(() => {}); // counter service down or blocked: the page just has no counter
})();
