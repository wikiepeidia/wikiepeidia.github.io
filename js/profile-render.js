// Pure HTML template builders for html/profile.html (browser + Node dual-export).
// All content comes from js/data.js (our own curated data), keeping templates simple and directly unit-testable.
(() => {
  const defaultT = (_, en, vars) => (vars && typeof en === "string"
    ? en.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
    : en);

  const link = (url, inner) => `<li><a href="${url}" target="_blank" rel="noreferrer">${inner}</a></li>`;

  // One chip: icon + name. flags (data.js): "plate", "wide" style the icon; "rare" = crossed out on the README
  const chip = ([name, url, icon, flags = ""], t = defaultT) => {
    const has = (f) => flags.split(" ").includes(f);
    const label = has("say") ? t(`name.${name}`, name) : name;
    const cls = ["plate", "wide"].filter(has).join(" ");
    return link(url, `${icon ? `<img src="${icon}" alt=""${cls ? ` class="${cls}"` : ""} width="22" height="22" loading="lazy">` : ""}${label}`
      + (has("rare") ? `<small class="rare">${t("pro.rare", "rarely used")}</small>` : ""));
  };

  // A titled group of linked chips (tools, socials, games), like the README tables
  const groups = (list, cls, t = defaultT) => list
    .map(({ group, items }) => `
    <div class="group">
      <h3>${t(`group.${group}`, group)}</h3>
      <ul class="${cls}">${items.map((item) => chip(item, t)).join("")}</ul>
    </div>`)
    .join("");

  const picture = (src, dark, alt, size) => `
  <picture>
    ${dark ? `<source media="(prefers-color-scheme: dark)" srcset="${dark}">` : ""}
    <img src="${src}" alt="${alt}" loading="lazy"${size ? ` width="${size[0]}" height="${size[1]}"` : ""}>
  </picture>`;

  const renderProjects = (projects, user, t = defaultT) => projects
    .map((p) => [p, p.org ? p.repo : `${user}/${p.repo}`])
    .map(([p, path]) => `
    <a class="project glow" href="https://github.com/${path}" target="_blank" rel="noreferrer">
      <h3>${t(`proj.title.${p.repo}`, p.title)}</h3>
      <p>${t(`proj.desc.${p.repo}`, p.desc)}</p>
      <ul>${p.tags.map((tag) => `<li>${tag}</li>`).join("")}</ul>
      <span class="repo">${path}</span>
    </a>`)
    .join("");

  const renderStats = (stats, t = defaultT) => stats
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

  const renderVideos = (videos, t = defaultT) => videos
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

  const renderOldSites = (sites, t = defaultT) => sites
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

  const renderQuote = (quote, t = defaultT) =>
    picture(quote.light, quote.dark, t("pro.quoteAlt", "Random programming quote"))
    + `<img class="ai-quote" src="${quote.ai}" alt="${t("pro.aiQuoteAlt", "Daily AI-generated programming quote")}" width="640" height="148" loading="lazy">`;

  const renderNowPlaying = (t = defaultT) => `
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
  </div>`;

  const renderSupport = (support) => support
    .map(([name, url, badge]) => link(url, `<img src="${badge}" alt="${name}" height="44">`))
    .join("");

  const renderBank = (bank, t = defaultT) => `
  <a href="${bank.light}" target="_blank" rel="noreferrer">${picture(bank.light, bank.dark, t("pro.bankAlt", bank.alt), bank.size)}</a>
  <figcaption>${t("pro.bankCaption", "Scan to transfer · Tap to enlarge")}</figcaption>`;

  const api = {
    link, chip, groups, picture,
    renderProjects, renderStats, renderVideos, renderOldSites, renderQuote, renderNowPlaying, renderSupport, renderBank,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.PROFILE_RENDER = api;
})();
