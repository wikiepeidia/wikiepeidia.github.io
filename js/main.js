// Renders the lists in html/profile.html from SITE (js/data.js). Content is our own, so innerHTML is safe here.
const $ = (id) => document.getElementById(id);
const t = I18N.t; // English fallback is the text right here or in data.js; js/i18n/profile.js has the rest

const link = (url, inner) => `<li><a href="${url}" target="_blank" rel="noreferrer">${inner}</a></li>`;

// One chip: icon + name. flags (data.js): "plate", "wide" style the icon; "rare" = crossed out on the README
const chip = ([name, url, icon, flags = ""]) => {
  const has = (f) => flags.split(" ").includes(f);
  if (has("say")) name = t(`name.${name}`, name);
  const cls = ["plate", "wide"].filter(has).join(" ");
  return link(url, `${icon ? `<img src="${icon}" alt=""${cls ? ` class="${cls}"` : ""} width="22" height="22" loading="lazy">` : ""}${name}`
    + (has("rare") ? `<small class="rare">${t("pro.rare", "rarely used")}</small>` : ""));
};

// A titled group of linked chips (tools, socials, games), like the README tables
const groups = (list, cls) => list
  .map(({ group, items }) => `
    <div class="group">
      <h3>${t(`group.${group}`, group)}</h3>
      <ul class="${cls}">${items.map(chip).join("")}</ul>
    </div>`)
  .join("");

const picture = (src, dark, alt, size) => `
  <picture>
    ${dark ? `<source media="(prefers-color-scheme: dark)" srcset="${dark}">` : ""}
    <img src="${src}" alt="${alt}" loading="lazy"${size ? ` width="${size[0]}" height="${size[1]}"` : ""}>
  </picture>`;

$("stack-list").innerHTML = groups(SITE.tools, "chips");

$("project-list").innerHTML = SITE.projects
  .map((p) => [p, p.org ? p.repo : `${USER}/${p.repo}`])
  .map(([p, path]) => `
    <a class="project glow" href="https://github.com/${path}" target="_blank" rel="noreferrer">
      <h3>${t(`proj.title.${p.repo}`, p.title)}</h3>
      <p>${t(`proj.desc.${p.repo}`, p.desc)}</p>
      <ul>${p.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
      <span class="repo">${path}</span>
    </a>`)
  .join("");

$("stats-list").innerHTML = SITE.stats
  .map((s) => {
    const links = s.links || (s.link ? [s.link] : []);
    const linksHtml = links.length
      ? `<div class="card-links">${links.map((l) => `<a class="try" href="${l.url}" target="_blank" rel="noreferrer">${t(l.key || `stat.link.${s.label}`, l.text)}&nbsp;↗</a>`).join("")}</div>`
      : "";
    return `
    <div class="card glow${s.wide ? " wide" : ""}${s.tall ? " tall" : ""}">
      <p>${t(`stat.${s.label}`, s.label)}</p>
      ${picture(s.src, s.dark, t(`stat.alt.${s.label}`, s.alt), s.size)}
      ${linksHtml}
    </div>`;
  })
  .join("");

$("video-list").innerHTML = SITE.videos
  .map((v) => `
    <figure class="video glow">
      <button class="play" aria-label="${t("pro.play", "Play video: {title}", { title: t(`video.title.${v.id}`, v.title) })}" data-title="${t(`video.title.${v.id}`, v.title)}"
        data-src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1${v.start ? `&start=${v.start}` : ""}">
        <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy">
      </button>
      <figcaption>
        <h3><a href="https://youtu.be/${v.id}${v.start ? `?t=${v.start}` : ""}" target="_blank" rel="noreferrer">${t(`video.title.${v.id}`, v.title)}</a></h3>
        <blockquote>${t(`video.quote.${v.id}`, v.quote)}</blockquote>
      </figcaption>
    </figure>`)
  .join("");

$("site-list").innerHTML = SITE.oldSites
  .map((s) => `
    <article class="xp">
      <div class="xp-bar"><span>${s.title} - Internet Explorer</span><i aria-hidden="true">✕</i></div>
      <div class="xp-screen">
        <button class="xp-load" data-src="${s.url}" data-title="${s.title}" data-class="site-frame"
          data-sandbox="allow-scripts allow-same-origin allow-popups allow-forms">
          <span>${t("pro.load", "▶ Load this masterpiece")}</span>
          <small>${s.url.replace("https://", "")}</small>
        </button>
      </div>
      <div class="xp-foot">
        <blockquote>${t(`site.quote.${s.title}`, s.quote)}</blockquote>
        <p>${s.year ? `<span>${s.year}</span>` : ""}<a href="${s.url}" target="_blank" rel="noreferrer">${t("pro.newTab", "Open in new tab ↗")}</a></p>
      </div>
    </article>`)
  .join("");

$("quote").insertAdjacentHTML("beforeend", picture(SITE.quote.light, SITE.quote.dark, t("pro.quoteAlt", "Random programming quote"))
  + `<img class="ai-quote" src="${SITE.quote.ai}" alt="${t("pro.aiQuoteAlt", "Daily AI-generated programming quote")}" width="640" height="148" loading="lazy">`);
$("social-list").innerHTML = groups(SITE.socials, "links");

// Games. I don't play anything, so "Currently playing" is a widget that crashed (same joke as the README);
// Retry just finds a new way to fail.
const errors = t("games.errors", SITE.games.errors);
let errorAt = Math.floor(Math.random() * errors.length);
$("game-list").innerHTML = `
  <div class="group">
    <h3>${t("games.now", "Currently playing")}</h3>
    <div class="now-playing">
      <pre aria-hidden="true"><code>&lt;div class="currently-playing"&gt;
  &lt;img src="{{ game.cover }}" alt="undefined"
  &lt;h3&gt;{{ game.title }}&lt;/h4&gt;
  &lt;p&gt;Hours played: NaN&lt;/p
&lt;/dvi</code></pre>
      <p class="crash" role="status"><span aria-hidden="true">✖ </span><span id="game-error"></span></p>
      <button class="btn" id="game-retry" type="button">${t("games.retry", "Retry")}</button>
    </div>
  </div>${groups(SITE.games.groups, "chips")}`;
$("game-error").textContent = errors[errorAt]; // plain text: some errors contain "<"
$("game-retry").addEventListener("click", () => {
  $("game-error").textContent = t("games.retrying", "Retrying…");
  setTimeout(() => { errorAt = (errorAt + 1) % errors.length; $("game-error").textContent = errors[errorAt]; }, 600);
});

$("support-list").innerHTML = SITE.support
  .map(([name, url, badge]) => link(url, `<img src="${badge}" alt="${name}" height="44">`))
  .join("");
$("bank").innerHTML = `
  <a href="${SITE.bank.light}" target="_blank" rel="noreferrer">${picture(SITE.bank.light, SITE.bank.dark, t("pro.bankAlt", SITE.bank.alt), SITE.bank.size)}</a>
  <figcaption>${t("pro.bankCaption", "Scan to transfer · Tap to enlarge")}</figcaption>`;

// Site-wide language switcher (defaults to "auto" / navigator.languages; saved under "wikiepeidia-site-lang")
const langSelect = $("lang-select");
if (langSelect && window.I18N) {
  langSelect.value = I18N.choice || "auto";
  langSelect.addEventListener("change", () => I18N.setLanguage?.(langSelect.value));
  addEventListener("storage", (e) => {
    if (e.key === I18N.KEY || e.key === null) I18N.setLanguage?.(e.newValue || "auto");
  });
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
