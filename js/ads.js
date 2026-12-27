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
    rank: "https://wikiepeidia.github.io/wikiepeidia/", // type a GitHub username, see its README rank and what it would feed the pet
    leaderboard: "https://wikiepeidia.github.io/wikiepeidia/leaderboard/", // Latest 1,000 + Top 1,000 Pure XP pet leaderboard
    details: "https://wikiepeidia.github.io/wikiepeidia/details.html", // local-only public/private GitHub stats breakdown
    ...Object.fromEntries(["wikiepeidia", "chuchoagaran", "ptm2409temp", "PROJECT_ACCOUNTS", "chinhang868"].map((c) => [c, `${YT}@${c}`])),
    ...Object.fromEntries(VIDEOS.map((id) => [id, `${YT}watch?v=${id}`])),
  };
  // picture size per slot (CSS pixels; we ask the APIs for 2x for sharp phones)
  const SIZES = { square: [300, 150], leaderboard: [96, 96], skyscraper: [160, 200], mobile: [100, 100] };
  const WIDTHS = { square: 300, leaderboard: 728, skyscraper: 160, mobile: 320 };
  const GAP = 24, MAX_EXTRAS = 16;
  const { t, lang } = I18N;
  const WHY = t("ads.why", [
    "You're seeing this because you have eyes.",
    "Our algorithm noticed you scrolled. Suspicious.",
    "Based on your interest in: breathing.",
    "Rick told us to show you this.",
    "You looked at a cat once in 2019.",
    "Because the real profile is further down and we're stalling.",
    "A rubber duck reviewed your browsing vibes and approved this ad.",
    "You clicked the info button. Bold of you to expect real info.",
    "Our AI flipped a coin and the coin landed sideways.",
    "Based on your recent activity of: opening 400 browser tabs.",
    "You once said \"you too\" to a waiter. The internet never forgets.",
    "Matched by our proprietary algorithm: Math.random() with extra chaos.",
    "Someone pushed directly to main on a Friday, so here you are.",
    "Your Wi-Fi packets looked lonely and needed a meme.",
    "Chosen by a senior golden retriever sitting on the keyboard.",
    "Because an ad blocker didn't stop us — certified pro move.",
    "You exist on Earth (probably), which puts you in our target market.",
    "Our neural network thinks you are a duck. Quack if true.",
    "Targeted using 0 cookies, 0 trackers, and 100% guesswork.",
    "Based on your preference for: not reading terms and conditions.",
    "We asked a fox what you might like. It just screamed.",
    "Selected because you haven't drunk water in 20 minutes.",
    "Because your posture currently resembles a shrimp.",
    "A 2018 Roblox script on an uncle's YouTube channel summoned this.",
    "Matched to your exact location: somewhere in front of a screen.",
    "You survived the rickroll at the top. Consider this a bonus round.",
    "Our ad auction ended in a tie between a cat and a teapot (HTTP 418).",
    "Shown because you still haven't exited Vim since 2014.",
    "Recommended by 9 out of 10 imaginary doctors.",
    "Because closing the previous ad clearly meant you wanted a weirder one.",
    "You blinked 3 seconds ago. Our completely fake sensors felt it.",
    "Assigned by cosmic ray bit-flip in our server's 2 GB of RAM.",
    "Based on your search history of: how to center a div.",
    "Because it is currently some time of day where you live.",
    "Picked out of a hat by a very confused pigeon.",
    "Our intern tripped over the Ethernet cable and this ad fell out.",
    "You are visitor #∞ to wonder why this button actually works.",
    "Because real ads spy on you and we'd rather just waste 3 seconds.",
    "Targeted by horoscope: Mercury is in retrograde, enjoy a fake ad.",
    "Our database is a 400 MB Excel file and this was row 42.",
    "Shown because you didn't press Ctrl+Shift+N fast enough.",
    "Based on your deep emotional bond with your snooze button.",
    "Because a tiny kaomoji (╯°□°)╯︵ ┻━┻ insisted you see this.",
    "You plugged a USB-A cable in wrong twice today. We know.",
    "Matched because you definitely meant to close those old tabs later.",
    "Sponsored by literally nobody with a budget of zero dollars.",
    "Our recommendation engine is just three hamsters on a wheel.",
    "Because scrolling past empty white space would have been boring.",
    "Chosen because you're curious enough to click tiny info icons.",
    "No reason at all. Pure, unfiltered, ethically sourced randomness.",
  ]);
  const SIGNALS = t("ads.signals", [
    "Data collected: 0 bytes · Vibes detected: immaculate",
    "Cookies eaten: all of them · Trackers: 0",
    "Algorithm IQ: room temperature · Accuracy: 0.00%",
    "Sponsor budget: $0.00 · Effort level: questionable",
    "Target audience: humans with eyes · Confidence: 999%",
    "Neural network: two ducks in a trench coat",
    "Ad auction bid: 1 imaginary internet point",
    "Personalization engine: crypto.getRandomValues()",
    "Privacy score: A++++ · For sale: literally nothing",
    "Served from: a potato running at 2 GB RAM",
    "Impression value: one (1) giggle",
    "Click-through rate: Rick Astley%",
    "Tracking pixels: 0 · Kaomoji pixels: plenty",
    "Targeted by: pure chaos and a coin flip",
    "Ad quality: certified artisanal nonsense",
    "Browser fingerprint: declined, we don't care",
    "Compliance: 100% meme · 0% scam",
    "Latency: 0 ms · Confusion: 100%",
    "Category: definitely not a real product",
    "Audit log: uncle still hasn't noticed @chinhang868",
  ]);
  const CLOSED = t("ads.closed", [
    "Ad closed. Finding you a worse one…",
    "Nice try. Summoning another fake ad…",
    "Ad banished to /dev/null. Spawning replacement…",
    "That one didn't spark joy. Rolling a weirder one…",
    "Cut off one parody ad, another takes its place…",
    "Closing ad… jk, loading a fresh meme…",
    "Gone! Here comes an even sillier one…",
    "Ad dismissed. Consulting the chaos engine…",
    "Poof! Pulling another nonsense ad from the hat…",
    "Fair enough. Fetching a duck (or a dog)…",
    "Ad deleted. Restoring backup joke…",
    "You closed it. Rick is drafting a replacement…",
    "Yeeted! Spinning the meme roulette…",
    "That ad has left the chat. Inviting another…",
    "Closed! 0% fewer ads, 100% fresher chaos…",
    "Ad archived in 2018. Loading a new one…",
    "Okay, okay, swapping it for something dumber…",
    "HTTP 410 Gone. Re-rolling your destiny…",
    "Ad closed. Our hamsters are fetching the next one…",
    "Dismissed! Please hold for worse marketing…",
    "Bye bye ad. Hello next random disaster…",
    "Slot cleared. Refilling with artisanal nonsense…",
    "Closed with style. Rolling next kaomoji combo…",
    "Ad evaporated. Condensing a new meme cloud…",
    "Thanks for the feedback! Ignoring it completely…",
  ]);
  let lastClosed = "";
  const pickOther = (list, prev) => {
    if (list.length < 2) return list[0];
    let v;
    do v = pick(list); while (v === prev);
    return v;
  };
  const fillWhy = (el) => {
    const reason = pickOther(WHY, el.dataset.why);
    const signal = pickOther(SIGNALS, el.dataset.sig);
    const icon = pickArt().text;
    el.dataset.why = reason;
    el.dataset.sig = signal;
    el.innerHTML = `<span class="ad-why-reason"><span aria-hidden="true">${esc(icon)}</span> ${esc(reason)}</span><span class="ad-why-meta">${esc(signal)}</span><span class="ad-why-note">${esc(t("ads.disclaimer", "Parody ad: nothing here is for sale and nothing about you is collected."))}</span>`;
  };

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
  const SHORT_KAOMOJI = KAOMOJI.filter((k) => k.length <= 7);
  const ART_KINDS = ["emoji", "kaomoji", "emoticon"];
  const pickArt = (ad = {}, compact = false) => {
    const kind = pick(ART_KINDS);
    if (kind === "emoji") return { kind, text: ad.emoji && rand() < 0.4 ? ad.emoji : pick(EMOJIS) };
    if (kind === "kaomoji") return { kind, text: pick(compact ? SHORT_KAOMOJI : KAOMOJI) };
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
    if (avoid !== undefined && all.length > 1 && deck[deck.length - 1].id === avoid) {
      if (deck.length === 1) deck.push(...shuffle(all.filter((a) => a.id !== avoid)));
      else deck.unshift(deck.pop());
    }
    return deck.pop();
  };

  const ICON_I = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  const render = (slot, ad) => {
    const size = slot.dataset.size in SIZES ? slot.dataset.size : "square";
    const link = ad.rick ? RICK : Object.hasOwn(GO, ad.go) ? GO[ad.go] : "";
    const style = STYLES.includes(ad.style) ? pick(STYLES) : ad.style; // valid styles randomize on every draw; unknown ones stay escaped
    const compact = size === "leaderboard" || size === "mobile";
    const art = pickArt(ad);
    const flair = pickArt(ad, compact);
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
        <div class="ad-why" hidden></div>
      </aside>`;
    const el = slot.firstElementChild;
    el.ad = ad;
    el._t = Date.now(); // lets index.html tell the 250ms ad-in fade apart from an adblocker forcing opacity: 0
    fillWhy(el.querySelector(".ad-why"));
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

  // Responsive row filler: measures blank horizontal space (wide screens or zoomed-out viewports) and plans
  // height-matched extra ads so rows pack edge-to-edge without orphan wraps; retracts cleanly when narrowed.
  const planExtras = (baseSizes, availWidth) => {
    const avail = Math.floor(availWidth) - 4; // small buffer prevents fractional zoom (67%, 110%, 125%) from wrapping
    const baseWidth = baseSizes.reduce((sum, s) => sum + (WIDTHS[s] || 300), 0) + Math.max(0, baseSizes.length - 1) * GAP;
    let rem = avail - baseWidth;
    if (rem <= 0) return [];

    const hasLead = baseSizes.includes("leaderboard");
    const hasSky = baseSizes.includes("skyscraper");
    const allMobile = baseSizes.every((s) => s === "mobile");
    const extras = [];
    let last = baseSizes[baseSizes.length - 1];

    while (extras.length < MAX_EXTRAS) {
      let nextSize = null;
      if (hasLead) {
        if (rem >= WIDTHS.leaderboard + GAP) nextSize = "leaderboard";
        else if (rem >= WIDTHS.mobile + GAP) nextSize = "mobile";
      } else if (allMobile) {
        if (rem >= WIDTHS.mobile + GAP) nextSize = "mobile";
      } else if (hasSky) {
        const prefer = last === "skyscraper" ? "square" : "skyscraper";
        const alt = prefer === "square" ? "skyscraper" : "square";
        if (rem >= WIDTHS[prefer] + GAP) nextSize = prefer;
        else if (rem >= WIDTHS[alt] + GAP) nextSize = alt;
      } else {
        if (rem >= WIDTHS.square + GAP) nextSize = "square";
      }
      if (!nextSize) break;
      extras.push(nextSize);
      rem -= WIDTHS[nextSize] + GAP;
      last = nextSize;
    }
    return extras;
  };

  const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const syncRow = (row, animate) => {
    const base = [...row.querySelectorAll(".ad-slot:not([data-extra])")];
    if (!base.length) return;
    // clear any half-finished exit ghosts before measuring so rapid resize/zoom stays exact
    row.querySelectorAll(".ad-slot[data-leaving]").forEach((el) => el.remove());

    const baseSizes = base.map((s) => s.dataset.size || "square");
    const want = planExtras(baseSizes, row.clientWidth);
    const have = [...row.querySelectorAll(".ad-slot[data-extra]")];
    if (have.length === want.length && have.every((s, i) => s.dataset.size === want[i])) return;

    const doMotion = animate && !reducedMotion();
    const rowRect = doMotion ? row.getBoundingClientRect() : null;
    const oldRects = new Map();
    if (doMotion) {
      for (const s of [...base, ...have]) oldRects.set(s, s.getBoundingClientRect());
    }

    let keep = 0;
    while (keep < have.length && keep < want.length && have[keep].dataset.size === want[keep]) keep++;
    const leaving = have.slice(keep);
    const toAdd = want.slice(keep);

    // Pin leaving extras out of flex flow so surviving cards FLIP-glide smoothly while extras exit faster (200ms)
    for (const s of leaving) {
      if (doMotion && typeof s.animate === "function") {
        const r = oldRects.get(s);
        s.dataset.leaving = "1";
        s.style.cssText = `position:absolute;left:${r.left - rowRect.left}px;top:${r.top - rowRect.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;`;
        const anim = s.animate(
          [
            { opacity: 1, transform: "scale(1) translateY(0)", filter: "blur(0px)" },
            { opacity: 0, transform: "scale(0.86) translateY(10px)", filter: "blur(4px)" },
          ],
          { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
        );
        anim.onfinish = () => s.remove();
        anim.oncancel = () => s.remove();
      } else {
        s.remove();
      }
    }

    const added = [];
    for (const size of toAdd) {
      const slot = document.createElement("div");
      slot.className = "ad-slot";
      slot.dataset.size = size;
      slot.dataset.extra = "1";
      slot.tabIndex = -1;
      row.append(slot);
      render(slot, next());
      added.push(slot);
    }

    if (doMotion) {
      const survivors = [...base, ...have.slice(0, keep)];
      for (const s of survivors) {
        const prev = oldRects.get(s);
        if (!prev) continue;
        const curr = s.getBoundingClientRect();
        const dx = prev.left - curr.left, dy = prev.top - curr.top;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          s.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
            { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
          );
        }
      }
      added.forEach((slot, idx) => {
        const card = slot.firstElementChild;
        if (!card || typeof card.animate !== "function") return;
        card.animate(
          [
            { opacity: 0, transform: "translateY(14px) scale(0.92)", filter: "blur(4px)" },
            { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0px)" },
          ],
          { duration: 360, delay: Math.min(idx * 45, 220), easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" }
        );
      });
    }
  };

  const syncRows = (animate = true) => {
    if (!wall || !all.length || !wall.hasAttribute("data-ready")) return;
    wall.querySelectorAll(".ad-row").forEach((row) => syncRow(row, animate));
  };

  window.ADS = { imageFor, randomImage, pickArt, planExtras, syncRows, IMAGES, GO, CHAOS, EMOJIS, KAOMOJI, EMOTICONS, STYLES, WHY, SIGNALS, CLOSED }; // for tests & index.html check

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
      if (why.hidden) fillWhy(why); // fresh random excuse + fake signal every time you open it
      why.hidden = !why.hidden;
      b.setAttribute("aria-expanded", String(!why.hidden));
    } else if (e.target.closest(".ad-x")) {
      // closing an ad just gets you a different one, like the real thing
      const slot = ad.closest(".ad-slot");
      if (!slot || slot.dataset.leaving) return;
      const closedId = ad.ad?.id;
      const msg = pickOther(Array.isArray(CLOSED) ? CLOSED : [CLOSED], lastClosed);
      lastClosed = msg;
      slot.innerHTML = `<p class="ad-gone" role="status">${esc(msg)}</p>`;
      slot.focus(); // the button is gone; keep keyboard users in the same spot
      setTimeout(() => { if (slot.isConnected && !slot.dataset.leaving) { render(slot, next(closedId)); window.__checkAds?.(); } }, 900);
    }
  });

  // React to window resize and browser zoom (Ctrl+-/Ctrl++ changes wall.clientWidth & visualViewport)
  let resizeTimer = 0, lastWidth = -1;
  const onResize = () => {
    const w = Math.round(wall.clientWidth);
    if (w === lastWidth) return;
    lastWidth = w;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => syncRows(true), 80);
  };
  if (typeof ResizeObserver === "function") new ResizeObserver(onResize).observe(wall);
  addEventListener("resize", onResize);
  window.visualViewport?.addEventListener("resize", onResize);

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
      lastWidth = Math.round(wall.clientWidth);
      syncRows(false); // immediately fill blank horizontal space for the initial viewport/zoom
      window.__checkAds?.();
    })
    .catch((err) => {
      wall.querySelectorAll(".ad-slot").forEach((s) => s.remove()); // no ads file: just the jokes in between
      if (err instanceof TypeError || err?.blocked) wall.dataset.blocked = "1"; // blocked by adblocker/network
      window.__checkAds?.();
    });
})();
