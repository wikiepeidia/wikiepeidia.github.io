// Pure rickCAPTCHA game rules and helpers (browser + Node dual-export).
(() => {
  const ORDER = ["robot", "grid", "lyric", "whack", "scratch", "done"];
  const POSTER = "https://static.wixstatic.com/media/481820_ca1bceebbaa64c23a988ee2a33e0e956f000.jpg/v1/fill/w_300,h_300,al_c,q_80/481820_ca1bceebbaa64c23a988ee2a33e0e956f000.jpg";
  const LOOKS = ["none", "hue-rotate(90deg)", "hue-rotate(200deg)", "grayscale(1)", "invert(1)", "sepia(1)", "blur(2px)", "saturate(4)", "contrast(3)"];
  const MOVES = ["none", "scaleX(-1)", "scale(1.6)", "rotate(180deg)", "scale(2.4)", "rotate(12deg) scale(1.3)"];
  const LYRICS = [
    ["Never gonna give you", "up"],
    ["Never gonna let you", "down"],
    ["Never gonna make you", "cry"],
    ["Never gonna say", "goodbye"],
    ["We're no strangers to", "love"],
  ];
  const NEED = 5;
  const SCRATCH = "https://scratch.mit.edu/projects/418132152/embed";
  const WAIT = 10;

  const letters = (s) => String(s ?? "").toLowerCase().replace(/[^a-z]/g, "");

  // "UP!", " up " and the whole line all count; empty strings and substrings like "cup" do not.
  const isLyricMatch = (input, pair) => {
    const said = letters(input);
    if (!said || !Array.isArray(pair) || pair.length < 2) return false;
    return said === letters(pair[1]) || said === letters(pair.join(" "));
  };

  // Pick a new runaway checkbox position far enough away from currentLeft (bounded retries so tiny arenas never hang).
  const nextDodgePosition = ({ arenaW, arenaH, boxW, boxH, currentLeft = 0, rng = Math.random }) => {
    const maxX = Math.max(0, arenaW - boxW);
    const maxY = Math.max(0, arenaH - boxH);
    let x = 0;
    for (let k = 0; k < 20; k++) {
      x = rng() * maxX;
      if (Math.abs(x - currentLeft) > maxX / 3) break;
    }
    return { x, y: rng() * maxY };
  };

  // Pick a random hole different from the current active hole.
  const nextWhackHole = (totalHoles, currentUp, rng = Math.random) => {
    if (totalHoles <= 1) return 0;
    let n;
    do n = Math.floor(rng() * totalHoles); while (n === currentUp);
    return n;
  };

  const progressPercent = (stepIndex, totalSteps) =>
    (totalSteps > 0 ? Math.min(100, Math.max(0, ((stepIndex + 1) / totalSteps) * 100)) : 0);

  const isValidStage = (name) => ORDER.includes(name);

  const api = {
    ORDER, POSTER, LOOKS, MOVES, LYRICS, NEED, SCRATCH, WAIT,
    letters, isLyricMatch, nextDodgePosition, nextWhackHole, progressPercent, isValidStage,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.CAPTCHA_CORE = api;
})();
