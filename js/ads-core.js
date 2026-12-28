// Pure parody-ad helpers: allowlist (GO), XSS escaping, chaos art/image planners, non-repeating deck, responsive row planner (browser + Node).
(() => {
  const RICK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  // The only places an ad may link to ("go": "<key>" in ads.json): wikiepeidia's own channels, games and old sites.
  // An unknown key just gets the joke button. Keeping URLs here means ads.json never holds a link.
  const YT = "https://www.youtube.com/";
  const VIDEOS = ["A-yt1UTzRFM", "e4S8x04DYkg", "uGXnbzjt1yE", "x83fFtAHtUk", "K-t_3nd1WNQ", "Nqevme5sKzY", "FEdH8OJEzDo"];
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

  const STYLES = ["saas", "infomercial", "luxury", "y2k", "corporate", "retro", "pastel"];
  const MEMEGEN = [
    "drake", "rollsafe", "fine", "fry", "both", "harold", "stonks", "gru", "pigeon", "buzz", "spongebob", "success",
    "doge", "distracted", "cheems", "disastergirl", "woman-cat", "two-buttons",
  ];
  const CODES = [200, 201, 204, 301, 302, 304, 400, 401, 403, 404, 405, 408, 409, 410, 418, 420, 429, 451, 500, 502, 503, 504, 508];

  // Chaos art pools: every ad randomly rolls between Emoji (own or totally unrelated), Kaomoji, and retro emoticons!
  const EMOJIS = [
    "🦆", "🐸", "💀", "🗿", "🤡", "🍞", "🧀", "🦝", "🎺", "🧻", "🛸", "🦖", "🦐", "🪩", "🥔", "🌶️", "🦥", "🐝",
    "🫠", "🫡", "🤪", "👾", "🧱", "🚌", "🎸", "🐈", "🐕", "🦊", "🍕", "☕", "🔥", "⚡", "🌈", "🎤", "🍪", "🎲", "🐙", "🐧", "🧃", "🦩",
  ];
  const KAOMOJI = [
    "¯\\_(ツ)_/¯", "(╯°□°)╯︵ ┻━┻", "┬─┬ノ( º _ ºノ)", "( ͡° ͜ʖ ͡°)", "ʕ•ᴥ•ʔ", "(づ｡◕‿‿◕｡)づ", "ヾ(⌐■_■)ノ♪",
    "ಠ_ಠ", "(☞ﾟヮﾟ)☞", "ᕕ( ᐛ )ᕗ", "(ง •̀_•́)ง", "ಥ_ಥ", "( •_•)>⌐■-■", "♪┏(・o･)┛♪", "(°ロ°) !", "ʕっ•ᴥ•ʔっ",
    "┌(▀Ĺ̯▀)┐", "(✿◠‿◠)", "¯\\_(⊙_ʖ⊙)_/¯", "(¬‿¬)", "ヽ(°〇°)ﾉ", "(⊙_⊙;)", "╰(*°▽°*)╯", "(ノಠ益ಠ)ノ彡┻━┻",
    "(=^･ω･^=)", "~(˘▾˘~)", "(づ￣ ³￣)づ", "( •̀ ω •́ )✧", "(｡•̀ᴗ-)✧", "(ノ_<。)",
  ];
  const EMOTICONS = [
    ":3", ">:3", "UwU", "OwO", "xD", "o_O", "T_T", ";_;", "^.^", ">:(", "B)", "=^._.^=", "<('.'<)",
    "(>'.')>", "o7", ">:D", ":-P", "(-_-)", "(*_*)", "8-)", "^o^", ">w<", "._.", ":D",
  ];
  const SHORT_KAOMOJI = KAOMOJI.filter((k) => k.length <= 7);
  const ART_KINDS = ["emoji", "kaomoji", "emoticon"];

  const CAT_SAYS = [
    "meow", "quack", "woof", "404", "no", "sus", "stonks", "bonk", "git push", "sudo", "loading...",
    "buy nothing", "rickroll", "skill issue", "bruh", "it works", "chaos", "why", "help", "ok",
  ];
  const MEME_LINES = [
    "duck ad / shows a dog meme", "scrolling for profile / finding 147 fake ads", "works on my machine / ships the machine",
    "closes one ad / gets a worse one", "borrows uncle's youtube / uploads 2018 roblox", "expects normal ad / gets random fox",
    "no trackers here / just pure chaos", "404 product not found / click anyway", "one meme / never enough memes",
    "uses adblock / misses the memes", "writing clean code / deploys on friday", "asks for more RAM / opens 400 tabs",
  ];
  const ANY = ["cat", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "status"];
  const CHAOS = ["cat", "catsays", "dog", "fox", "duck", "photo", "meme", "devmeme", "robloxmeme", "imgflip", "memegen", "status", "thumb"];

  // Cryptographic RNG when available for genuinely unbiased randomness across ads, styles, art and image sources.
  const rand = () => (typeof crypto !== "undefined" && crypto.getRandomValues
    ? crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
    : Math.random());
  const pick = (list, rng = rand) => list[Math.floor(rng() * list.length)];
  const pickOther = (list, prev, rng = rand) => {
    if (list.length < 2) return list[0];
    let v;
    do v = pick(list, rng); while (v === prev);
    return v;
  };
  const rnd = (rng = rand) => Math.floor(rng() * 36 ** 8).toString(36).padStart(8, "0"); // new URL each time, so caches never repeat
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  // memegen.link's escapes for text in a URL path (space is _, and _ - ? / etc. have their own codes)
  const memeText = (s) => encodeURIComponent(
    String(s)
      .replace(/[_-]/g, "$&$&")
      .replace(/ /g, "_")
      .replace(/[?&%#/\\<>"]/g, (c) => ({ "?": "~q", "&": "~a", "%": "~p", "#": "~h", "/": "~s", "\\": "~b", "<": "~l", ">": "~g", '"': "''" })[c])
  );
  const https = (src) => {
    if (typeof src !== "string" || !/^https:\/\//.test(src)) throw new Error("not an https picture");
    return src;
  };

  const pickArt = (ad = {}, compact = false, rng = rand) => {
    const kind = pick(ART_KINDS, rng);
    if (kind === "emoji") return { kind, text: ad.emoji && rng() < 0.4 ? ad.emoji : pick(EMOJIS, rng) };
    if (kind === "kaomoji") return { kind, text: pick(compact ? SHORT_KAOMOJI : KAOMOJI, rng) };
    return { kind, text: pick(EMOTICONS, rng) };
  };

  const resolveAdLink = (ad = {}) => (ad.rick ? RICK : Object.hasOwn(GO, ad.go) ? GO[ad.go] : "");
  const resolveAdStyle = (ad = {}, rng = rand) => (STYLES.includes(ad.style) ? pick(STYLES, rng) : ad.style);

  // Shuffled deck (Fisher-Yates): no ad shows twice until every one has been seen, and closing an ad won't immediately repeat it.
  const shuffle = (list, rng = rand) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const createDeck = (all, rng = rand) => {
    let deck = [];
    return (avoid) => {
      if (!deck.length) deck = shuffle(all, rng);
      if (avoid !== undefined && all.length > 1 && deck[deck.length - 1].id === avoid) {
        if (deck.length === 1) deck.push(...shuffle(all.filter((a) => a.id !== avoid), rng));
        else deck.unshift(deck.pop());
      }
      return deck.pop();
    };
  };

  const buildChaosAd = (kind, ad = {}, rng = rand) => ({
    ...ad,
    says: kind === "catsays" ? (ad.says && !ad.says.includes(" / ") && rng() < 0.3 ? ad.says : pick(CAT_SAYS, rng))
      : kind === "memegen" ? (ad.says && ad.says.includes(" / ") && rng() < 0.3 ? ad.says : pick(MEME_LINES, rng))
      : ad.says,
    meme: kind === "memegen" ? (ad.meme && rng() < 0.3 ? ad.meme : pick(MEMEGEN, rng)) : ad.meme,
    code: kind === "status" ? (ad.code && rng() < 0.3 ? ad.code : pick(CODES, rng)) : ad.code,
    go: kind === "thumb" ? (VIDEOS.includes(ad.go) && rng() < 0.4 ? ad.go : pick(VIDEOS, rng)) : ad.go,
  });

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

  // Parse raw assets/ads*.json text, distinguishing adblocker noop surrogates (empty / "{}") from server glitches.
  const parseAdsPayload = (rawText) => {
    const body = String(rawText ?? "").trim();
    if (!body) { const e = new Error("empty"); e.blocked = true; throw e; }
    let data;
    try { data = JSON.parse(body); } catch { throw new Error("bad-json"); }
    if (!Array.isArray(data)) { const e = new Error("not-array"); e.blocked = body === "{}"; throw e; }
    return data.filter((ad) => ad && ad.headline && ad.cta && ad.punch);
  };

  const api = {
    RICK, YT, VIDEOS, GO, SIZES, WIDTHS, GAP, MAX_EXTRAS,
    STYLES, MEMEGEN, CODES, EMOJIS, KAOMOJI, SHORT_KAOMOJI, EMOTICONS, ART_KINDS,
    CAT_SAYS, MEME_LINES, ANY, CHAOS,
    rand, pick, pickOther, rnd, esc, memeText, https, pickArt, resolveAdLink, resolveAdStyle,
    shuffle, createDeck, buildChaosAd, planExtras, parseAdsPayload,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.ADS_CORE = api;
})();
