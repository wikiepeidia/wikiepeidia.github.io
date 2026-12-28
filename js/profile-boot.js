// Synchronous <head> boot script for html/profile.html: enforces the rickCAPTCHA gate before first paint
// and marks <html class="js"> for progressive scroll-reveal styles.
(() => {
  // Accept ?let-in=once ONLY when navigated directly from same-origin captcha.html (fallback when js/captcha.js failed to load).
  const isCaptchaEscape = () => {
    try {
      if (new URLSearchParams(location.search).get("let-in") !== "once" || !document.referrer) return false;
      const ref = new URL(document.referrer, location.href);
      return ref.origin === location.origin && ref.pathname.endsWith("/captcha.html");
    } catch { return false; }
  };
  const stripEscapeQuery = () => {
    try {
      const u = new URL(location.href);
      if (u.searchParams.has("let-in")) {
        u.searchParams.delete("let-in");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      }
    } catch {}
  };

  // No skipping the rickCAPTCHA: opened directly, this page sends you through it first (replace, so Back still works).
  // Finishing every game lets you in for good; its "I'm boring" link uses up a one-visit ticket.
  // Storage blocked: we can't remember anything, so let people in rather than loop.
  try {
    if (localStorage.getItem("human") !== "1") {
      if (sessionStorage.getItem("let-in-once")) {
        sessionStorage.removeItem("let-in-once");
        window.__oneVisit = true; // remembers this exact document came via "I'm boring", not a cleared durable pass
      } else if (isCaptchaEscape()) {
        window.__oneVisit = true;
      } else {
        location.replace("captcha.html");
        return;
      }
    }
  } catch {}
  stripEscapeQuery();
  window.__profileGateChecked = true;
  document.documentElement.classList.add("js");
})();
