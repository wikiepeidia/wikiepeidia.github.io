// Profile runtime (html/profile.html): renders SITE (js/data.js) via PROFILE_RENDER (js/profile-render.js),
// wires the language switcher, click-to-load embeds, scroll reveal, scrollspy, glow effect, and terminal typing.
(() => {
  // Fallback captcha gate if synchronous <head> js/profile-boot.js failed to load on a flaky connection:
  // still blocks direct unauthorized visits AND consumes one-visit tickets so they cannot be reused later.
  if (!window.__profileGateChecked) {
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
    try {
      if (localStorage.getItem("human") !== "1") {
        if (sessionStorage.getItem("let-in-once")) {
          sessionStorage.removeItem("let-in-once");
          window.__oneVisit = true;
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
  }

  const $ = (id) => document.getElementById(id);
  const t = (key, en, vars) => (window.I18N?.t ? window.I18N.t(key, en, vars)
    : (vars && typeof en === "string" ? en.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : en));

  // Site-wide language switcher (defaults to "auto" / navigator.languages; saved under "wikiepeidia-site-lang")
  const langSelect = $("lang-select");
  if (langSelect && window.I18N) {
    langSelect.value = I18N.choice || "auto";
    langSelect.addEventListener("change", () => I18N.setLanguage?.(langSelect.value));
    addEventListener("storage", (e) => {
      if (e.key === I18N.KEY || e.key === null) I18N.syncLanguage?.();
    });
  }

  const R = globalThis.PROFILE_RENDER;
  if (R && typeof SITE !== "undefined") {
    $("stack-list").innerHTML = R.groups(SITE.tools, "chips", t);
    $("project-list").innerHTML = R.renderProjects(SITE.projects, USER, t);
    $("stats-list").innerHTML = R.renderStats(SITE.stats, t);
    $("video-list").innerHTML = R.renderVideos(SITE.videos, t);
    $("site-list").innerHTML = R.renderOldSites(SITE.oldSites, t);
    $("quote").insertAdjacentHTML("beforeend", R.renderQuote(SITE.quote, t));
    $("social-list").innerHTML = R.groups(SITE.socials, "links", t);

    // Games. I don't play anything, so "Currently playing" is a widget that crashed (same joke as the README);
    // Retry just finds a new way to fail.
    const errors = t("games.errors", SITE.games.errors);
    let errorAt = Math.floor(Math.random() * errors.length);
    $("game-list").innerHTML = R.renderNowPlaying(t) + R.groups(SITE.games.groups, "chips", t);
    $("game-error").textContent = errors[errorAt]; // plain text: some errors contain "<"
    $("game-retry").addEventListener("click", () => {
      $("game-error").textContent = t("games.retrying", "Retrying…");
      setTimeout(() => { errorAt = (errorAt + 1) % errors.length; $("game-error").textContent = errors[errorAt]; }, 600);
    });

    $("support-list").innerHTML = R.renderSupport(SITE.support);
    $("bank").innerHTML = R.renderBank(SITE.bank, t);
  }

  // --- motion ---
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveal, staggered by position among siblings (CSS: [data-reveal])
  const revealer = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    revealer.unobserve(e.target);
  }), { threshold: 0.12 });
  document.querySelectorAll("section h2, dl, #quote picture, #quote .ai-quote, .group h3, .chips li, .project, .card, .video, .xp, .links li, #bank").forEach((el) => {
    el.dataset.reveal = "";
    el.style.setProperty("--i", Math.min([...el.parentNode.children].indexOf(el), 10));
    revealer.observe(el);
  });

  // Click-to-load embeds: the [data-src] button is swapped for the real iframe, so YouTube
  // and the (heavy) Wix pages cost nothing until someone actually wants them
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-src]");
    if (!btn) return;
    const frame = document.createElement("iframe");
    frame.src = btn.dataset.src;
    frame.title = btn.dataset.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    if (btn.dataset.class) frame.className = btn.dataset.class;
    if (btn.dataset.sandbox) frame.setAttribute("sandbox", btn.dataset.sandbox); // no top-window redirects
    btn.replaceWith(frame);
    frame.focus();
  });

  // Wix pages are desktop-only, so render them at 1280px and scale down to the card (CSS: --s)
  const fit = new ResizeObserver((entries) => entries.forEach((e) =>
    e.target.style.setProperty("--s", e.contentRect.width / 1280)));
  document.querySelectorAll(".xp-screen").forEach((el) => fit.observe(el));

  // Cursor-following glow on .glow cards
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest?.(".glow");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`);
    el.style.setProperty("--y", `${e.clientY - r.top}px`);
  });

  // Scroll progress bar + nav border
  const nav = document.querySelector(".nav");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    document.documentElement.style.setProperty("--p", max > 0 ? scrollY / max : 0);
    nav.classList.toggle("scrolled", scrollY > 8);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Highlight the nav link of the section in the middle of the screen
  const navLinks = [...document.querySelectorAll(".nav ul a")];
  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle("active", a.hash === `#${e.target.id}`));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section[id]").forEach((s) => spy.observe(s));

  // Type out the hero terminal; it is fully written in the HTML, so no-JS / reduced motion just shows it
  if (!reduceMotion) {
    const body = document.querySelector(".term-body");
    const lines = [...body.children];
    const texts = lines.map((p) => p.textContent);
    body.style.minHeight = `${body.offsetHeight}px`; // keep the box from growing while typing
    lines.forEach((p) => { p.textContent = ""; p.hidden = true; });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      await wait(900);
      for (const [i, p] of lines.entries()) {
        p.hidden = false;
        if (p.classList.contains("cmd")) {
          p.classList.add("typing");
          for (const ch of texts[i]) { p.textContent += ch; await wait(40 + Math.random() * 60); }
          p.classList.remove("typing");
          await wait(280);
        } else {
          p.textContent = texts[i];
          await wait(380);
        }
      }
    })();
  }
})();
