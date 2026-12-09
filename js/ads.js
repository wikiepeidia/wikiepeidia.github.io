// Parody ad wall on the homepage, between the rickroll and the "View my real profile" button.
// Ads come from assets/ads.json; pictures from free random-image APIs (cats, dogs, foxes, ducks, memes, photos,
// HTTP-status pets, video thumbnails). Nothing is sold and nothing is collected: every ad is tagged "Ad" and its "why"
// note says it's a parody. Buttons only reveal the joke, rickroll you, or open one of wikiepeidia's own places (GO).
(() => {
  const RICK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  // The only places an ad may link to ("go": "<key>" in ads.json): wikiepeidia's own channels, games and old sites.
  // An unknown key just gets the joke button. Keeping URLs here means ads.json never holds a link.
  const YT = "https://www.youtube.com/";
  const VIDEOS = ["A-yt1UTzRFM", "e4S8x04DYkg", "uGXnbzjt1yE", "x83fFtAHtUk", "K-t_3nd1WNQ", "Nqevme5sKzY", "FEdH8OJEzDo"]; // profile videos, friends, and 2018 uncle-account Roblox classics
  const GO = {
    wix: "https://phamtheminh2409.wixsite.com/mysite", // the 2020 original of this homepage, archived 31/8/2020 11:56 AM
    website: "https://phamtheminh2409.wixsite.com/website", // where that Wix site lives on, updated
    xp: "https://dtichoai.wixsite.com/windowsxp",
    robloxsite: "https://dtichoai.wixsite.com/roblox",
    shop: "https://phamtheminh2409.wixsite.com/wikiepeidiashop",
    scratch: "https://scratch.mit.edu/users/phamtheminh/",
    roblox: "https://www.roblox.com/users/186311650/profile",
    ...Object.fromEntries(["wikiepeidia", "chuchoagaran", "ptm2409temp", "PROJECT_ACCOUNTS", "chinhang868"].map((c) => [c, `${YT}@${c}`])),
    ...Object.fromEntries(VIDEOS.map((id) => [id, `${YT}watch?v=${id}`])),
  };
  // picture size per slot (CSS pixels; we ask the APIs for 2x for sharp phones)
  const SIZES = { square: [300, 150], leaderboard: [96, 96], skyscraper: [160, 200], mobile: [100, 100] };
  const { t, lang } = I18N;
  const WHY = t("ads.why", [
    "You're seeing this because you have eyes.",
    "Our algorithm noticed you scrolled. Suspicious.",
    "Based on your interest in: breathing.",
    "Rick told us to show you this.",
    "You looked at a cat once in 2019.",
    "Because the real profile is further down and we're stalling.",
  ]);

  // Cryptographic RNG when available for genuinely unbiased randomness across ads, styles, art and image sources.
  const rand = () => (typeof crypto !== "undefined" && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 : Math.random());
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const rnd = () => Math.floor(rand() * 36 ** 8).toString(36).padStart(8, "0"); // new URL each time, so caches never repeat a picture
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const json = async (url) => { // gives up after 6 s: a hung API must not leave an ad waiting forever
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000);
    try {
      const r = await fetch(url, { signal: stop.signal, cache: "no-store" }); // no-store: a new meme/dog/fox every time, not the cached one
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return await r.json();
    } finally { clearTimeout(t); }
  };
  // memegen.link's escapes for text in a URL path (space is _, and _ - ? / etc. have their own codes)
  const memeText = (s) => encodeURIComponent(s.replace(/[_-]/g, "$&$&").replace(/ /g, "_")
    .replace(/[?&%#/\\<>"]/g, (c) => ({ "?": "~q", "&": "~a", "%": "~p", "#": "~h", "/": "~s", "\\": "~b", "<": "~l", ">": "~g", '"': "''" })[c]));
  const STYLES = ["saas", "infomercial", "luxury", "y2k", "corporate", "retro", "pastel"];
  const MEMEGEN = ["drake", "rollsafe", "fine", "fry", "both", "harold", "stonks", "gru", "pigeon", "buzz", "spongebob", "success",
    "doge", "distracted", "cheems", "disastergirl", "woman-cat", "two-buttons"];
  const CODES = [200, 201, 204, 301, 302, 304, 400, 401, 403, 404, 405, 408, 409, 410, 418, 420, 429, 451, 500, 502, 503, 504, 508];
  // Chaos art pools: every ad randomly rolls between Emoji (own or totally unrelated), Kaomoji, and retro emoticons!
  const EMOJIS = ["🦆", "🐸", "💀", "🗿", "🤡", "🍞", "🧀", "🦝", "🎺", "🧻", "🛸", "🦖", "🦐", "🪩", "🥔", "🌶️", "🦥", "🐝",
    "🫠", "🫡", "🤪", "👾", "🧱", "🚌", "🎸", "🐈", "🐕", "🦊", "🍕", "☕", "🔥", "⚡", "🌈", "🎤", "🍪", "🎲", "🐙", "🐧", "🧃", "🦩"];
  const KAOMOJI = [
    "¯\\_(ツ)_/¯", "(╯°□°)╯︵ ┻━┻", "┬─┬ノ( º _ ºノ)", "( ͡° ͜ʖ ͡°)", "ʕ•ᴥ•ʔ", "(づ｡◕‿‿◕｡)づ", "ヾ(⌐■_■)ノ♪",
    "ಠ_ಠ", "(☞ﾟヮﾟ)☞", "ᕕ( ᐛ )ᕗ", "(ง •̀_•́)ง", "ಥ_ಥ", "( •_•)>⌐■-■", "♪┏(・o･)┛♪", "(°ロ°) !", "ʕっ•ᴥ•ʔっ",
    "┌(▀Ĺ̯▀)┐", "(✿◠‿◠)", "¯\\_(⊙_ʖ⊙)_/¯", "(¬‿¬)", "ヽ(°〇°)ﾉ", "(⊙_⊙;)", "╰(*°▽°*)╯", "(ノಠ益ಠ)ノ彡┻━┻",
    "(=^･ω･^=)", "~(˘▾˘~)", "(づ￣ ³￣)づ", "( •̀ ω •́ )✧", "(｡•̀ᴗ-)✧", "(ノ_<。)",
  ];
  const EMOTICONS = [":3", ">:3", "UwU", "OwO", "xD", "o_O", "T_T", ";_;", "^.^", ">:(", "B)", "=^._.^=", "<('.'<)",
    "(>'.')>", "o7", ">:D", ":-P", "(-_-)", "(*_*)", "8-)", "^o^", ">w<", "._.", ":D"];
  const ART_KINDS = ["emoji", "kaomoji", "emoticon"];
  const pickArt = (ad = {}) => {
    const kind = pick(ART_KINDS);
    if (kind === "emoji") return { kind, text: ad.emoji && rand() < 0.4 ? ad.emoji : pick(EMOJIS) };
    if (kind === "kaomoji") return { kind, text: pick(KAOMOJI) };
    return { kind, text: pick(EMOTICONS) };
  };
  // Chaos captions for when ANY ad randomly rolls a talking cat or memegen template (e.g. a duck ad rolling a dog/drake meme)
  const CAT_SAYS = ["meow", "quack", "woof", "404", "no", "sus", "stonks", "bonk", "git push", "sudo", "loading...",
    "buy nothing", "rickroll", "skill issue", "bruh", "it works", "chaos", "why", "help", "ok"];
  const MEME_LINES = [
    "duck ad / shows a dog meme", "scrolling for profile / finding 147 fake ads", "works on my machine / ships the machine",
    "closes one ad / gets a worse one", "borrows uncle's youtube / uploads 2018 roblox", "expects normal ad / gets random fox",
    "no trackers here / just pure chaos", "404 product not found / click anyway", "one meme / never enough memes",
    "uses adblock / misses the memes", "writing clean code / deploys on friday", "asks for more RAM / opens 400 tabs",
  ];
  const reddit = (sub) => async () => {
    const m = await json(`https://meme-api.com/gimme/${sub}`);
    if (m.nsfw || m.spoiler) throw new Error("not that meme");
    return { src: https(m.url), alt: t("ads.alt.meme", "Meme: {title}", { title: m.title }) };
  };
  const https = (src) => { if (!/^https:\/\//.test(src)) throw new Error("not an https picture"); return src; }; // API answers are not ours

  // Each source gives {src, alt}. The JSON ones all send Access-Control-Allow-Origin: *.
  const IMAGES = {
    cat: (w, h) => ({ src: `https://cataas.com/cat?width=${w}&height=${h}&r=${rnd()}`, alt: t("ads.alt.cat", "A random cat") }),
    catsays: (w, h, ad) => ({
      src: `https://cataas.com/cat/says/${encodeURIComponent(ad.says)}?fontSize=${Math.round(w / 8)}&fontColor=white&width=${w}&height=${h}&r=${rnd()}`,
      alt: t("ads.alt.catsays", 'A random cat saying "{says}"', { says: ad.says }),
    }),
    dog: async () => ({ src: https((await json("https://dog.ceo/api/breeds/image/random")).message), alt: t("ads.alt.dog", "A random dog") }),
    fox: async () => ({ src: https((await json("https://randomfox.ca/floof/")).image), alt: t("ads.alt.fox", "A random fox") }),
    duck: () => ({ src: `https://random-d.uk/api/randomimg?r=${rnd()}`, alt: t("ads.alt.duck", "A random duck") }),
    photo: (w, h) => ({ src: `https://picsum.photos/seed/${rnd()}/${w}/${h}`, alt: t("ads.alt.photo", "A random photo") }),
    meme: reddit("wholesomememes"),
    devmeme: reddit("ProgrammerHumor"),
    robloxmeme: reddit("ROBLOXmemes"),
    // one of the 100 most-captioned meme templates, blank: the ad is the caption
    imgflip: async () => {
      const m = pick((await json("https://api.imgflip.com/get_memes")).data.memes);
      return { src: https(m.url), alt: t("ads.alt.imgflip", "Meme template: {name}", { name: m.name }) };
    },
    // the ad's own "top / bottom" lines drawn on a classic template (meme: "drake" etc.)
    memegen: (w, h, ad) => ({
      src: `https://api.memegen.link/images/${MEMEGEN.includes(ad.meme) ? ad.meme : "rollsafe"}/${ad.says.split(" / ").map(memeText).join("/")}.png?width=${w}`,
      alt: t("ads.alt.memegen", 'Meme: "{says}"', { says: ad.says }),
    }),
    // an HTTP status code explained by a cat (http.cat) or a dog (http.dog); the ad may pick its code ("code": 301)
    status: (w, h, ad) => {
      const code = CODES.includes(ad.code) ? ad.code : pick(CODES), pet = pick(["cat", "dog"]);
      return { src: `https://http.${pet}/${code}.jpg`, alt: t(`ads.alt.http${pet}`, `HTTP {code}, explained by a ${pet}`, { code }) };
    },
    // the thumbnail of the video the ad links to
    thumb: (w, h, ad) => ({ src: `https://i.ytimg.com/vi/${ad.go}/mqdefault.jpg`, alt: t("ads.alt.thumb", "Video thumbnail") }),
  };
  const ANY = ["cat", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "status"];
  const CHAOS = ["cat", "catsays", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "memegen", "status", "thumb"];
  const imageFor = async (kind, w, h, ad = {}) => {
    if (kind === "catsays" && !ad.says) kind = "cat";
    if ((kind === "memegen" && !ad.says) || (kind === "thumb" && !VIDEOS.includes(ad.go))) kind = "any";
    if (!IMAGES[kind]) kind = pick(ANY); // "any", or a kind this page doesn't know
    return IMAGES[kind](w, h, ad);
  };
  // Live wall chaos roller: ignores the ad's category so a duck ad can roll a dog meme, HTTP 418 cat, drake meme, etc.
  const randomImage = async (w, h, ad = {}) => {
    const kind = pick(CHAOS);
    const chaosAd = {
      ...ad,
      says: kind === "catsays" ? (ad.says && !ad.says.includes(" / ") && rand() < 0.3 ? ad.says : pick(CAT_SAYS))
        : kind === "memegen" ? (ad.says && ad.says.includes(" / ") && rand() < 0.3 ? ad.says : pick(MEME_LINES))
        : ad.says,
      meme: kind === "memegen" ? (ad.meme && rand() < 0.3 ? ad.meme : pick(MEMEGEN)) : ad.meme,
      code: kind === "status" ? (ad.code && rand() < 0.3 ? ad.code : pick(CODES)) : ad.code,
      go: kind === "thumb" ? (VIDEOS.includes(ad.go) && rand() < 0.4 ? ad.go : pick(VIDEOS)) : ad.go,
    };
    return { ...(await imageFor(kind, w, h, chaosAd)), kind };
  };

  // Shuffled deck (Fisher-Yates): no ad shows twice until every one has been seen, and closing an ad won't immediately repeat it.
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  let all = [], deck = [];
  const next = (avoid) => {
    if (!deck.length) deck = shuffle(all);
    if (avoid !== undefined && deck.length > 1 && deck[deck.length - 1].id === avoid) deck.unshift(deck.pop());
    return deck.pop();
  };

  const ICON_I = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  const render = (slot, ad) => {
    const size = slot.dataset.size in SIZES ? slot.dataset.size : "square";
    const link = ad.rick ? RICK : Object.hasOwn(GO, ad.go) ? GO[ad.go] : "";
    const style = STYLES.includes(ad.style) ? pick(STYLES) : ad.style; // valid styles randomize on every draw; unknown ones stay escaped
    const art = pickArt(ad);
    const flair = pickArt(ad);
    const cta = link
      ? `<a class="ad-cta" href="${link}" target="_blank" rel="noreferrer">${esc(ad.cta)} <span aria-hidden="true">↗</span></a>`
      : `<button class="ad-cta" type="button">${esc(ad.cta)}</button>`;
    slot.innerHTML = `
      <aside class="ad ad-${size} s-${esc(style)}" aria-label="${esc(t("ads.label", "Parody ad: {brand}", { brand: ad.brand }))}" data-id="${Number(ad.id)}">
        <div class="ad-bar">
          <span class="ad-tag">${esc(t("ads.tag", "Ad"))}</span>
          <button class="ad-i" type="button" aria-expanded="false" aria-label="${esc(t("ads.whyButton", "Why am I seeing this ad?"))}">${ICON_I}</button>
          <button class="ad-x" type="button" aria-label="${esc(t("ads.close", "Close ad"))}">${ICON_X}</button>
        </div>
        <div class="ad-img"><span class="ad-emoji art-${art.kind}" data-art="${art.kind}" aria-hidden="true">${esc(art.text)}</span><span class="ad-flair art-${flair.kind}" data-art="${flair.kind}" aria-hidden="true">${esc(flair.text)}</span></div>
        <div class="ad-copy">
          <p class="ad-brand">${esc(ad.brand)}</p>
          <p class="ad-h">${esc(ad.headline)}</p>
          <p class="ad-b">${esc(ad.body)}</p>
          ${cta}
          <p class="ad-punch" aria-live="polite"></p>
        </div>
        <p class="ad-why" hidden>${esc(pick(WHY))} ${esc(t("ads.disclaimer", "Parody ad: nothing here is for sale and nothing about you is collected."))}</p>
      </aside>`;
    const el = slot.firstElementChild;
    el.ad = ad;
    el._t = Date.now(); // lets index.html tell the 250ms ad-in fade apart from an adblocker forcing opacity: 0
    seen.observe(el);
  };

  // Pictures load only when an ad scrolls near the screen: no API calls for ads nobody looks at.
  const seen = new IntersectionObserver((entries) => entries.forEach(async ({ isIntersecting, target: el }) => {
    if (!isIntersecting || !el.isConnected) return;
    seen.unobserve(el);
    const slot = el.closest(".ad-slot");
    if (!slot) return;
    const [w, h] = SIZES[slot.dataset.size] || SIZES.square;
    try {
      const { src, alt, kind } = await randomImage(w * 2, h * 2, el.ad);
      if (!el.isConnected) return; // closed or removed while the image API was answering
      const img = new Image(w, h);
      img.alt = alt;
      img.dataset.kind = kind;
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.onload = () => img.classList.add("in");
      img.onerror = () => img.remove(); // blocked or broken: the emoji/kaomoji/emoticon underneath stays
      img.src = src;
      el.querySelector(".ad-img")?.append(img);
    } catch { /* API blocked or down: the emoji/kaomoji/emoticon is the picture */ }
  }), { rootMargin: "400px 0px" });

  window.ADS = { imageFor, randomImage, pickArt, IMAGES, GO, CHAOS, EMOJIS, KAOMOJI, EMOTICONS, STYLES }; // for tests & index.html check

  const wall = document.getElementById("ads");
  if (!wall) return;

  // If css/ads.css was blocked or replaced with an empty stylesheet, don't render unstyled broken cards.
  if (getComputedStyle(document.documentElement).getPropertyValue("--ads-css").trim() !== "1") {
    wall.querySelectorAll(".ad-slot").forEach((s) => s.remove());
    wall.dataset.blocked = "1";
    window.__checkAds?.();
    return;
  }

  wall.addEventListener("click", (e) => {
    const ad = e.target.closest(".ad");
    if (!ad) return;
    if (e.target.closest(".ad-cta")) {
      ad.querySelector(".ad-punch").textContent = ad.ad.punch;
      ad.classList.add("told");
    } else if (e.target.closest(".ad-i")) {
      const b = e.target.closest(".ad-i"), why = ad.querySelector(".ad-why");
      why.hidden = !why.hidden;
      b.setAttribute("aria-expanded", String(!why.hidden));
    } else if (e.target.closest(".ad-x")) {
      // closing an ad just gets you a different one, like the real thing
      const slot = ad.closest(".ad-slot");
      if (!slot) return;
      const closedId = ad.ad?.id;
      slot.innerHTML = `<p class="ad-gone" role="status">${esc(t("ads.closed", "Ad closed. Finding you a worse one…"))}</p>`;
      slot.focus(); // the button is gone; keep keyboard users in the same spot
      setTimeout(() => { if (slot.isConnected) { render(slot, next(closedId)); window.__checkAds?.(); } }, 900);
    }
  });

  // the ads in the visitor's language (assets/ads.<lang>.json), or the English ones if that file is missing
  const load = (url) => fetch(url).then((r) => {
    if (!r.ok) { const e = new Error(r.status); e.status = r.status; throw e; }
    return r.text().then((txt) => {
      const body = txt.trim();
      if (!body) { const e = new Error("empty"); e.blocked = true; throw e; } // adblocker empty/nooptext reply
      let data;
      try { data = JSON.parse(body); } catch { throw new Error("bad-json"); }
      if (!Array.isArray(data)) { const e = new Error("not-array"); e.blocked = body === "{}"; throw e; } // adblocker noopjson
      return data;
    });
  });
  (lang === "en" ? load("assets/ads.json") : load(`assets/ads.${lang}.json`).catch(() => load("assets/ads.json")))
    .then((list) => {
      all = list.filter((ad) => ad && ad.headline && ad.cta && ad.punch);
      if (!all.length) throw new Error("no ads");
      const slots = wall.querySelectorAll(".ad-slot");
      if (!slots.length) {
        wall.dataset.blocked = "1"; // all slots were already stripped from the DOM by an adblocker before ads.js ran
        window.__checkAds?.();
        return;
      }
      slots.forEach((slot) => render(slot, next()));
      wall.dataset.ready = "";
      window.__checkAds?.();
    })
    .catch((err) => {
      wall.querySelectorAll(".ad-slot").forEach((s) => s.remove()); // no ads file: just the jokes in between
      if (err instanceof TypeError || err?.blocked) wall.dataset.blocked = "1"; // blocked by adblocker/network
      window.__checkAds?.();
    });
})();
