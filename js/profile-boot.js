// Synchronous <head> boot script for html/profile.html: enforces the rickCAPTCHA gate before first paint
// and marks <html class="js"> for progressive scroll-reveal styles.
(() => {
  // No skipping the rickCAPTCHA: opened directly, this page sends you through it first (replace, so Back still works).
  // Finishing every game lets you in for good; its "I'm boring" link uses up a one-visit ticket.
  // Storage blocked: we can't remember anything, so let people in rather than loop.
  try {
    if (localStorage.getItem("human") !== "1") {
      if (sessionStorage.getItem("let-in-once")) {
        sessionStorage.removeItem("let-in-once");
        window.__oneVisit = true; // remembers this exact document came via "I'm boring", not a cleared durable pass
      } else {
        location.replace("captcha.html");
        return;
      }
    }
  } catch {}
  document.documentElement.classList.add("js");
})();
