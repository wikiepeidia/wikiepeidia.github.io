// rickCAPTCHA runtime (html/captcha.html): five joke "prove you're human" games + persistent/one-visit gate.
(() => {
  const core = globalThis.CAPTCHA_CORE || {
    ORDER: ["robot", "grid", "lyric", "whack", "scratch", "done"],
    POSTER: "https://static.wixstatic.com/media/481820_ca1bceebbaa64c23a988ee2a33e0e956f000.jpg/v1/fill/w_300,h_300,al_c,q_80/481820_ca1bceebbaa64c23a988ee2a33e0e956f000.jpg",
    LOOKS: ["none", "hue-rotate(90deg)", "hue-rotate(200deg)", "grayscale(1)", "invert(1)", "sepia(1)", "blur(2px)", "saturate(4)", "contrast(3)"],
    MOVES: ["none", "scaleX(-1)", "scale(1.6)", "rotate(180deg)", "scale(2.4)", "rotate(12deg) scale(1.3)"],
    LYRICS: [
      ["Never gonna give you", "up"], ["Never gonna let you", "down"], ["Never gonna make you", "cry"],
      ["Never gonna say", "goodbye"], ["We're no strangers to", "love"],
    ],
    NEED: 5,
    SCRATCH: "https://scratch.mit.edu/projects/418132152/embed",
    WAIT: 10,
    letters: (s) => String(s ?? "").toLowerCase().replace(/[^a-z]/g, ""),
    isLyricMatch: (input, pair) => {
      const said = String(input ?? "").toLowerCase().replace(/[^a-z]/g, "");
      const norm = (x) => String(x).toLowerCase().replace(/[^a-z]/g, "");
      return Boolean(said) && (said === norm(pair[1]) || said === norm(pair.join(" ")));
    },
    nextDodgePosition: ({ arenaW, arenaH, boxW, boxH, currentLeft }) => {
      const maxX = Math.max(0, arenaW - boxW), maxY = Math.max(0, arenaH - boxH);
      let x = 0;
      for (let k = 0; k < 20; k++) { x = Math.random() * maxX; if (Math.abs(x - currentLeft) > maxX / 3) break; }
      return { x, y: Math.random() * maxY };
    },
    nextWhackHole: (total, currentUp) => {
      let n;
      do n = Math.floor(Math.random() * total); while (n === currentUp);
      return n;
    },
    progressPercent: (i, total) => ((i + 1) / total) * 100,
  };

  const { ORDER, POSTER, LOOKS, MOVES, LYRICS, NEED, SCRATCH, WAIT, letters, isLyricMatch, nextDodgePosition, nextWhackHole, progressPercent } = core;
  const $ = (s) => document.querySelector(s);
  const t = (key, en, vars) => (window.I18N?.t ? window.I18N.t(key, en, vars)
    : (vars && typeof en === "string" ? en.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : en));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const hint = (stageName, text, ok = false) => {
    const h = $(`[data-stage="${stageName}"] .hint`);
    h.textContent = text;
    h.classList.toggle("ok", ok);
  };

  // Finishing every game is remembered for good (localStorage: every tab, after restarts). The "I'm boring" link only
  // gets you in once (a one-visit ticket in this tab), so next time it's the captcha again.
  // Storage can throw (blocked cookies, some private modes): then we just don't remember.
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  };

  // Leaving for the profile *replaces* this page in history, so Back on the profile goes to the homepage
  // instead of dropping people into the middle of a captcha (or straight into another redirect).
  const exit = () => location.replace("profile.html");
  document.querySelectorAll("[data-exit]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    if (a.classList.contains("escape")) try { sessionStorage.setItem("let-in-once", "1"); } catch {}
    exit();
  }));

  const start = {};
  let stage = null;
  const go = (name) => {
    if (stage === name) return;
    stage = name;
    document.querySelectorAll("[data-stage]").forEach((s) => (s.hidden = s.dataset.stage !== name));
    const i = ORDER.indexOf(name);
    $("#step").textContent = name === "done"
      ? t("cap.step.done", "Done")
      : t("cap.step", "Step {n} of {total}", { n: i + 1, total: ORDER.length - 1 });
    $(`[data-stage="${name}"] h2`).focus();
    start[name]?.();
  };

  // Expose stage jumper & lyrics table for automated tests (a11y, i18n, captcha specs).
  window.go = go;
  window.LYRICS = LYRICS;

  // 1. The checkbox runs away three times, then gives up: from the mouse as it comes near, and on phones it
  //    un-ticks itself and jumps away after a tap. Keyboard users just tick it (no trolling people who can't chase it).
  const TAUNTS = t("cap.robot.taunts", ["nope 🙃", "too slow 😏", "ok last one I swear"]);
  const robot = $("#robot"), arena = $(".arena");
  let dodges = 0, lastPointer = "";
  const dodge = () => {
    if (dodges >= TAUNTS.length) return false;
    hint("robot", TAUNTS[dodges++]);
    const { x, y } = nextDodgePosition({
      arenaW: arena.clientWidth,
      arenaH: arena.clientHeight,
      boxW: robot.offsetWidth,
      boxH: robot.offsetHeight,
      currentLeft: robot.offsetLeft,
    });
    robot.style.left = `${x}px`;
    robot.style.top = `${y}px`;
    if (dodges === TAUNTS.length) hint("robot", t("cap.robot.fine", "fine. 😮‍💨 tick it."));
    return true;
  };
  robot.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !$("#robot-box").checked) dodge(); });
  robot.addEventListener("pointerdown", (e) => (lastPointer = e.pointerType));
  $("#robot-box").addEventListener("change", (e) => {
    const tapped = lastPointer === "touch" || lastPointer === "pen";
    lastPointer = ""; // a later Space press is the keyboard, not the finger
    if (!e.target.checked) return;
    if (tapped && dodge()) { e.target.checked = false; return; }
    e.target.disabled = true;
    hint("robot", t("cap.robot.ok", "✓ human-ish"), true);
    setTimeout(() => go("grid"), 700);
  });

  // 2. Every square is Rick. The only right answer is all nine.
  const MISSED = t("cap.grid.missed", ["You missed a Rick. 👀", "Look closer. He's in there.", "Never gonna let you skip one."]);
  let gridTries = 0;
  const gridEl = $("#grid");
  // Capture-phase error handler removes broken poster imgs cleanly without inline onerror attributes.
  gridEl.addEventListener("error", (e) => { if (e.target?.tagName === "IMG") e.target.remove(); }, true);
  const deal = () => {
    gridEl.innerHTML = [...LOOKS].sort(() => Math.random() - 0.5).map((look, i) => `
      <button class="tile" type="button" aria-pressed="false" aria-label="${t("cap.grid.square", "Square {n}", { n: i + 1 })}">🕺<img src="${POSTER}" alt=""
        style="filter:${look};transform:${pick(MOVES)}"></button>`).join("");
  };
  start.grid = deal;
  gridEl.addEventListener("click", (e) => {
    const tile = e.target.closest(".tile");
    if (tile) tile.setAttribute("aria-pressed", tile.getAttribute("aria-pressed") === "true" ? "false" : "true");
  });
  $("#grid-new").addEventListener("click", () => { deal(); hint("grid", t("cap.grid.again", "New challenge: it's Rick again.")); });
  $("#grid-verify").addEventListener("click", (e) => {
    const picked = gridEl.querySelectorAll('[aria-pressed="true"]').length;
    if (picked === 0) return hint("grid", t("cap.grid.none", "Select something, robot."));
    if (picked < LOOKS.length) return hint("grid", MISSED[gridTries++ % MISSED.length]);
    e.target.disabled = true; // a double click must not skip a stage
    hint("grid", t("cap.grid.ok", "He was in every square. He always is."), true);
    setTimeout(() => go("lyric"), 900);
  });

  // 3. Finish the lyric. "UP!", " up " and the whole line all count; "cup" does not.
  const WRONG = t("cap.lyric.wrong", ["Wrong. Rick is disappointed in you.", "Have you even been rickrolled before?", "Hint: you know the rules, and so do I."]);
  let lyric, lyricTries = 0, lyricDone = false;
  start.lyric = () => {
    lyric = pick(LYRICS);
    $("#lyric-line").textContent = lyric[0];
    $("#lyric-in").focus();
  };
  $("#lyric-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (lyricDone) return;
    const raw = $("#lyric-in").value;
    if (!letters(raw)) return hint("lyric", t("cap.lyric.none", "Type something, robot."));
    if (!isLyricMatch(raw, lyric)) return hint("lyric", WRONG[lyricTries++ % WRONG.length]);
    lyricDone = true;
    hint("lyric", t("cap.lyric.ok", "Rick is proud of you. 🥲"), true);
    setTimeout(() => go("whack"), 900);
  });

  // 4. Whack-a-Rick: he pops up in a new hole every 0.9 s; bonk him five times.
  const BONKS = t("cap.whack.bonks", ["bonk!", "BONK", "he felt that", "never gonna give up tho"]);
  const WHIFFS = t("cap.whack.whiffs", ["whiff", "that's a hole", "he's not there 😭"]);
  const EMPTY = t("cap.whack.empty", "Empty hole"), RICK = t("cap.whack.rick", "Rick! Bonk him");
  $("#holes").innerHTML = Array.from({ length: 9 }, () => `<button class="hole" type="button" aria-label="${EMPTY}"><span>🕺</span></button>`).join("");
  const holes = [...document.querySelectorAll(".hole")];
  let score = 0, misses = 0, up = -1, popper = null;
  const setUp = (n) => {
    if (up >= 0) { holes[up].classList.remove("up"); holes[up].setAttribute("aria-label", EMPTY); }
    up = n;
    if (n >= 0) { holes[n].classList.add("up"); holes[n].setAttribute("aria-label", RICK); }
  };
  const pop = () => setUp(nextWhackHole(holes.length, up));
  const run = () => { clearInterval(popper); popper = setInterval(pop, 900); };
  start.whack = () => { pop(); run(); };
  holes.forEach((h, i) => h.addEventListener("click", () => {
    if (score >= NEED) return;
    if (i !== up) return hint("whack", WHIFFS[misses++ % WHIFFS.length]);
    $("#score").textContent = ++score;
    setUp(-1); // gone the moment he's hit, so a double click only counts once
    if (score < NEED) { hint("whack", BONKS[(score - 1) % BONKS.length]); return run(); }
    clearInterval(popper);
    hint("whack", t("cap.whack.ok", "Rick has been bonked into submission."), true);
    setTimeout(() => go("scratch"), 900);
  }));

  // 5. The original 2020 Scratch rickroll. Scratch can't tell us if they pressed the green flag (it's another site),
  //    so the button just unlocks after 10 seconds of "watching". The player loads only now, not for everyone.
  const done5 = $("#scratch-done");
  let left = WAIT, timer = null;
  const label = () => (done5.textContent = left > 0
    ? t("cap.scratch.wait", "I've been rickrolled ({n})", { n: left })
    : t("cap.scratch.ready", "I've been rickrolled ✓"));
  label();
  start.scratch = () => {
    $("#scratch-frame").src = SCRATCH;
    clearInterval(timer);
    timer = setInterval(() => {
      left--;
      label();
      if (left > 0) return;
      clearInterval(timer);
      done5.disabled = false;
    }, 1000);
  };
  done5.addEventListener("click", () => {
    done5.disabled = true; // a double click must not skip anything
    hint("scratch", t("cap.scratch.ok", "Certified rickrolled. Welcome, human."), true);
    setTimeout(() => go("done"), 900);
  });

  // Done: fake "verifying" lines, remember it for this tab, then off to the real profile.
  const STATUS = t("cap.done.statuses", ["Checking vibes…", "Counting Ricks…", "Asking Rick for permission…", "He said yes. 🕺"]);
  start.done = () => {
    store.set("human", "1");
    STATUS.forEach((s, i) => setTimeout(() => {
      $("#status").textContent = s;
      $(".bar i").style.width = `${progressPercent(i, STATUS.length)}%`;
    }, i * 700));
    setTimeout(exit, STATUS.length * 700 + 300);
  };

  if (store.get("human") === "1") {
    $("#done-title").textContent = t("cap.done.back", "Welcome back, human. Still verified.");
    go("done");
  } else {
    go("robot");
  }
})();
