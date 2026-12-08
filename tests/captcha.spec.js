// The rickCAPTCHA gauntlet (html/captcha.html) between the homepage and the real profile.
// The page clock is paused, so every timer (stage changes, Whack-a-Rick, the final redirect) moves only when a test says so.
const { test, expect } = require("@playwright/test");
const { PHONE, TINY } = require("./helpers");

const URL = "/html/captcha.html";
const T0 = new Date("2026-12-07T12:00:00Z").getTime();
const tick = (page, ms) => page.clock.runFor(ms);
const stage = (page, name) => page.locator(`[data-stage="${name}"]`);
const hint = (page, name) => stage(page, name).locator(".hint");

test.beforeEach(async ({ page }) => {
  // offline: the page must not need anything from outside (and the homepage some tests start on must not fetch ads or the counter)
  await page.route((url) => url.hostname !== "localhost", (r) => r.abort());
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY }));
  await page.clock.install({ time: T0 });
  await page.clock.pauseAt(T0 + 1000);
});

// --- helpers that play each stage the quick way ---
const passRobot = async (page) => {
  await page.locator("#robot-box").focus();
  await page.keyboard.press("Space"); // keyboard users are never trolled
  await tick(page, 800);
};
const passGrid = async (page) => {
  for (const tile of await page.locator(".tile").all()) await tile.click();
  await page.locator("#grid-verify").click();
  await tick(page, 1000);
};
const lyricAnswer = async (page) => {
  const line = await page.locator("#lyric-line").textContent();
  return { line, word: await page.evaluate((l) => LYRICS.find(([q]) => q === l)[1], line) };
};
const passLyric = async (page) => {
  await page.locator("#lyric-in").fill((await lyricAnswer(page)).word);
  await page.keyboard.press("Enter");
  await tick(page, 1000);
};
const passWhack = async (page) => {
  for (let i = 0; i < 5; i++) {
    await page.locator(".hole.up").click();
    if (i < 4) await tick(page, 900);
  }
  await tick(page, 1000);
};
const passScratch = async (page) => {
  await tick(page, 10000);
  await page.locator("#scratch-done").click();
  await tick(page, 1000);
};
const playAll = async (page) => { await passRobot(page); await passGrid(page); await passLyric(page); await passWhack(page); await passScratch(page); };

test("full run: five games, then the real profile", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(URL);
  await expect(page.locator("#step")).toHaveText("Step 1 of 5");
  await passRobot(page);
  await expect(page.locator("#step")).toHaveText("Step 2 of 5");
  await passGrid(page);
  await expect(page.locator("#step")).toHaveText("Step 3 of 5");
  await passLyric(page);
  await expect(page.locator("#step")).toHaveText("Step 4 of 5");
  await passWhack(page);
  await expect(page.locator("#step")).toHaveText("Step 5 of 5");
  await passScratch(page);
  await expect(stage(page, "done")).toBeVisible();
  await expect(page.locator("#done-title")).toHaveText("You are 0% robot, 100% rickrolled.");
  await tick(page, 3500);
  await expect(page).toHaveURL(/\/html\/profile\.html$/);
  await expect(page.locator("#project-list .project").first()).toBeAttached();
  expect(errors).toEqual([]);
});

test.describe("1. the runaway checkbox", () => {
  test("runs from the mouse 3 times, stays inside its box, then can be ticked", async ({ page }) => {
    await page.goto(URL);
    const robot = page.locator("#robot");
    const arena = await page.locator(".arena").boundingBox();
    for (const taunt of ["nope", "too slow", "fine."]) {
      const before = await robot.boundingBox();
      await page.mouse.move(0, 0);
      await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
      await expect(hint(page, "robot")).toContainText(taunt);
      const after = await robot.boundingBox();
      expect(after.x).not.toBe(before.x);
      expect(after.x).toBeGreaterThanOrEqual(arena.x);
      expect(after.x + after.width).toBeLessThanOrEqual(arena.x + arena.width + 1);
      expect(after.y + after.height).toBeLessThanOrEqual(arena.y + arena.height + 1);
    }
    await page.locator("#robot-box").click();
    await expect(page.locator("#robot-box")).toBeChecked();
    await expect(hint(page, "robot")).toHaveText("✓ human-ish");
  });

  test("keyboard users tick it straight away (no chasing)", async ({ page }) => {
    await page.goto(URL);
    await page.locator("#robot-box").focus();
    await page.keyboard.press("Space");
    await expect(page.locator("#robot-box")).toBeChecked();
    await tick(page, 800);
    await expect(stage(page, "grid")).toBeVisible();
  });

  test("ticking it twice fast does not skip a stage", async ({ page }) => {
    await page.goto(URL);
    await page.locator("#robot-box").focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Space"); // box is disabled after the first one
    await tick(page, 3000);
    await expect(stage(page, "grid")).toBeVisible();
  });
});

test.describe("2. select every Rick", () => {
  test.beforeEach(async ({ page }) => { await page.goto(URL); await passRobot(page); });

  test("nothing picked, some picked, all picked", async ({ page }) => {
    await page.locator("#grid-verify").click();
    await expect(hint(page, "grid")).toHaveText("Select something, robot.");
    const tiles = await page.locator(".tile").all();
    expect(tiles).toHaveLength(9);
    for (const t of tiles.slice(0, 8)) await t.click();
    await page.locator("#grid-verify").click();
    await expect(hint(page, "grid")).toHaveText("You missed a Rick. 👀");
    await page.locator("#grid-verify").click();
    await expect(hint(page, "grid")).toHaveText("Look closer. He's in there.");
    await tiles[8].click();
    await page.locator("#grid-verify").click();
    await expect(hint(page, "grid")).toContainText("He was in every square");
  });

  test("tapping a square twice un-selects it", async ({ page }) => {
    const tile = page.locator(".tile").first();
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "false");
  });

  test("double-clicking Verify does not skip the lyric stage", async ({ page }) => {
    for (const t of await page.locator(".tile").all()) await t.click();
    await page.locator("#grid-verify").dblclick();
    await tick(page, 3000);
    await expect(stage(page, "lyric")).toBeVisible();
  });

  test("New challenge deals 9 fresh, unselected squares", async ({ page }) => {
    await page.locator(".tile").first().click();
    await page.locator("#grid-new").click();
    await expect(page.locator(".tile")).toHaveCount(9);
    await expect(page.locator('.tile[aria-pressed="true"]')).toHaveCount(0);
    await expect(hint(page, "grid")).toContainText("it's Rick again");
  });

  test("Rick's picture blocked: every square falls back to 🕺 and is still playable", async ({ page }) => {
    await expect.poll(() => page.locator(".tile img").count()).toBe(0); // broken images removed
    await expect(page.locator(".tile").first()).toContainText("🕺");
    await passGrid(page);
    await expect(stage(page, "lyric")).toBeVisible();
  });
});

test.describe("3. finish the lyric", () => {
  test.beforeEach(async ({ page }) => { await page.goto(URL); await passRobot(page); await passGrid(page); });

  test("every line has an answer", async ({ page }) => {
    const lyrics = await page.evaluate(() => LYRICS);
    expect(lyrics.length).toBeGreaterThanOrEqual(3);
    for (const [line, word] of lyrics) { expect(line).toBeTruthy(); expect(word).toMatch(/^[a-z]+$/); }
  });

  test("the input gets focus so phones open the keyboard", async ({ page }) => {
    await expect(page.locator("#lyric-in")).toBeFocused();
  });

  test("empty and wrong answers are roasted, not accepted", async ({ page }) => {
    const { word } = await lyricAnswer(page);
    for (const [typed, roast] of [["", "Type something"], ["   ", "Type something"], [`c${word}`, "Wrong"], ["never", "Have you even"]]) {
      await page.locator("#lyric-in").fill(typed);
      await page.keyboard.press("Enter");
      await expect(hint(page, "lyric")).toContainText(roast);
    }
    await tick(page, 2000);
    await expect(stage(page, "lyric")).toBeVisible();
  });

  for (const variant of ["shouting", "spaces", "whole line"]) {
    test(`accepts the answer typed with ${variant}`, async ({ page }) => {
      const { line, word } = await lyricAnswer(page);
      const typed = { shouting: `${word.toUpperCase()}!!`, spaces: `   ${word}  `, "whole line": `${line} ${word}` }[variant];
      await page.locator("#lyric-in").fill(typed);
      await page.keyboard.press("Enter");
      await expect(hint(page, "lyric")).toContainText("Rick is proud");
      await tick(page, 1000);
      await expect(stage(page, "whack")).toBeVisible();
    });
  }

  test("pressing Enter again after the right answer does not double-advance", async ({ page }) => {
    await page.locator("#lyric-in").fill((await lyricAnswer(page)).word);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await tick(page, 3000);
    await expect(stage(page, "whack")).toBeVisible();
    await expect(page.locator(".hole.up")).toHaveCount(1); // the game started once, not twice
  });
});

test.describe("4. whack-a-Rick", () => {
  test.beforeEach(async ({ page }) => { await page.goto(URL); await passRobot(page); await passGrid(page); await passLyric(page); });
  const score = (page) => page.locator("#score");

  test("exactly one Rick is up at a time and he never pops in the same hole twice in a row", async ({ page }) => {
    let last = -1;
    for (let i = 0; i < 15; i++) {
      await expect(page.locator(".hole.up")).toHaveCount(1);
      const at = await page.locator(".hole").evaluateAll((hs) => hs.findIndex((h) => h.classList.contains("up")));
      expect(at).not.toBe(last);
      last = at;
      await tick(page, 900);
    }
  });

  test("whiffing an empty hole is mocked but scores nothing", async ({ page }) => {
    await page.locator(".hole:not(.up)").first().click();
    await expect(hint(page, "whack")).toHaveText("whiff");
    await expect(score(page)).toHaveText("0");
  });

  test("a double click on Rick counts once (he's gone after the first bonk)", async ({ page }) => {
    await page.locator(".hole.up").dblclick();
    await expect(score(page)).toHaveText("1");
    await expect(page.locator(".hole.up")).toHaveCount(0);
  });

  test("the hole says what's in it, for screen readers", async ({ page }) => {
    await expect(page.locator(".hole.up")).toHaveAttribute("aria-label", "Rick! Bonk him");
    await expect(page.locator(".hole:not(.up)").first()).toHaveAttribute("aria-label", "Empty hole");
  });

  test("after 5 bonks the game stops: no more Ricks, extra clicks do nothing", async ({ page }) => {
    await passWhack(page);
    await expect(score(page)).toHaveText("5");
    await tick(page, 5000);
    await expect(page.locator(".hole.up")).toHaveCount(0);
  });
});

test.describe("5. the 2020 Scratch rickroll", () => {
  const frame = (page) => page.locator("#scratch-frame");
  const button = (page) => page.locator("#scratch-done");
  test.beforeEach(async ({ page }) => { await page.goto(URL); });

  test("Scratch only loads for people who get this far", async ({ page }) => {
    expect(await frame(page).getAttribute("src")).toBeNull();
    await passRobot(page); await passGrid(page); await passLyric(page); await passWhack(page);
    await expect(stage(page, "scratch")).toBeVisible();
    await expect(frame(page)).toHaveAttribute("src", "https://scratch.mit.edu/projects/418132152/embed");
    await expect(frame(page)).toHaveAttribute("title", /RICKROLL.*phamtheminh/);
  });

  test("the button counts down 10 seconds, then unlocks", async ({ page }) => {
    await page.evaluate(() => go("scratch"));
    await expect(button(page)).toBeDisabled();
    await expect(button(page)).toHaveText("I've been rickrolled (10)");
    await tick(page, 3000);
    await expect(button(page)).toHaveText("I've been rickrolled (7)");
    await expect(button(page)).toBeDisabled();
    await tick(page, 7000);
    await expect(button(page)).toHaveText("I've been rickrolled ✓");
    await expect(button(page)).toBeEnabled();
    await tick(page, 5000); // the countdown stops at zero, never negative
    await expect(button(page)).toHaveText("I've been rickrolled ✓");
  });

  test("clicking it (even twice) moves on to the end once", async ({ page }) => {
    await page.evaluate(() => go("scratch"));
    await tick(page, 10000);
    await button(page).dblclick();
    await expect(hint(page, "scratch")).toHaveText("Certified rickrolled. Welcome, human.");
    await expect(button(page)).toBeDisabled();
    await tick(page, 1000);
    await expect(stage(page, "done")).toBeVisible();
    await tick(page, 3500);
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
  });

  test("Scratch blocked (it is, in these tests): a link to the project, and the step still finishes", async ({ page }) => {
    await page.evaluate(() => go("scratch"));
    const link = page.getByRole("link", { name: /Open it on Scratch/ });
    await expect(link).toHaveAttribute("href", "https://scratch.mit.edu/projects/418132152/");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noreferrer");
    await tick(page, 10000);
    await expect(button(page)).toBeEnabled();
  });

  test("the escape link still works during the countdown", async ({ page }) => {
    await page.evaluate(() => go("scratch"));
    await page.getByRole("link", { name: /I'm boring/ }).click();
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
  });
});

test.describe("leaving, coming back, and the Back button", () => {
  test("after the games, Back on the profile goes to the homepage, not back into the captcha", async ({ page }) => {
    await page.route(/youtube\.com\/embed/, (r) => r.fulfill({ contentType: "text/html", body: "" }));
    await page.goto("/");
    await page.getByRole("link", { name: "View my real profile" }).click();
    await playAll(page);
    await tick(page, 3500);
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("the Continue button on the last screen also replaces the captcha in history", async ({ page }) => {
    await page.goto("/");
    await page.goto(URL);
    await playAll(page);
    await page.getByRole("link", { name: "Continue →" }).click();
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("the 'I'm boring' escape works mid-game and Back skips the captcha too", async ({ page }) => {
    await page.goto("/");
    await page.goto(URL);
    await passRobot(page);
    await page.getByRole("link", { name: /I'm boring/ }).click();
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("already verified in this tab: 'Welcome back' and straight through", async ({ page }) => {
    await page.goto(URL);
    await playAll(page);
    await tick(page, 3500);
    await page.goto(URL);
    await expect(page.locator("#done-title")).toContainText("Welcome back");
    await expect(stage(page, "robot")).toBeHidden();
    await tick(page, 3500);
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
  });

  test("finishing is remembered for good: other tabs, and after closing the browser", async ({ page, context, browser }) => {
    await page.goto(URL);
    await playAll(page);
    await tick(page, 3500);
    const other = await context.newPage();
    await other.goto(URL);
    await expect(other.locator("#done-title")).toContainText("Welcome back");
    const later = await browser.newContext({ storageState: await context.storageState() }); // same browser, another day
    const again = await later.newPage();
    await again.goto("/html/profile.html");
    await expect(again).toHaveURL(/\/html\/profile\.html$/);
    await later.close();
  });

  test("storage blocked (privacy settings): no crash, the games still work, just not remembered", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const no = () => { throw new DOMException("blocked", "SecurityError"); };
      Object.defineProperty(window, "sessionStorage", { get: no });
      Object.defineProperty(window, "localStorage", { get: no });
    });
    await page.goto(URL);
    await playAll(page);
    await tick(page, 3500);
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
    await page.goto(URL);
    await expect(stage(page, "robot")).toBeVisible(); // couldn't remember, so play again
    expect(errors).toEqual([]);
  });

  test("leaving during the final countdown and coming Back: redirect still happens once", async ({ page }) => {
    await page.goto("/");
    await page.goto(URL);
    await playAll(page);
    await page.goBack();
    await page.goForward();
    await tick(page, 3500);
    await expect(page).toHaveURL(/\/html\/profile\.html$/);
  });
});

test.describe("phone", () => {
  test.use(PHONE);

  test("taps get trolled too: the box un-ticks and jumps away 3 times, then stays", async ({ page }) => {
    await page.goto(URL);
    const box = page.locator("#robot-box");
    for (const taunt of ["nope", "too slow", "fine."]) {
      const before = await page.locator("#robot").boundingBox();
      await box.tap();
      await expect(hint(page, "robot")).toContainText(taunt);
      await expect(box).not.toBeChecked();
      expect((await page.locator("#robot").boundingBox()).x).not.toBe(before.x);
    }
    await box.tap();
    await expect(box).toBeChecked();
  });

  test("the whole run works with taps only, and nothing scrolls sideways", async ({ page }) => {
    await page.goto(URL);
    for (let i = 0; i < 4; i++) await page.locator("#robot-box").tap();
    await tick(page, 800);
    for (const t of await page.locator(".tile").all()) await t.tap();
    await page.locator("#grid-verify").tap();
    await tick(page, 1000);
    await passLyric(page);
    for (let i = 0; i < 5; i++) { await page.locator(".hole.up").tap(); if (i < 4) await tick(page, 900); }
    await tick(page, 11000);
    await page.locator("#scratch-done").tap();
    await tick(page, 1000);
    await expect(stage(page, "done")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("tap targets are thumb-sized (44px or more)", async ({ page }) => {
    await page.goto(URL);
    await passRobot(page);
    for (const sel of [".tile >> nth=0", "#grid-verify", "#grid-new", ".escape"]) {
      const b = await page.locator(sel).boundingBox();
      expect(b.height, sel).toBeGreaterThanOrEqual(44);
    }
  });

  test("the Scratch player fits the phone, keeps its shape, and its buttons are thumb-sized", async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => go("scratch"));
    const f = await page.locator("#scratch-frame").boundingBox();
    expect(f.x).toBeGreaterThanOrEqual(0);
    expect(f.x + f.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(f.width / f.height).toBeCloseTo(485 / 402, 1);
    for (const sel of ["#scratch-done", ".small a"]) expect((await page.locator(sel).boundingBox()).height, sel).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("no double-tap zoom delay on buttons (whack-a-Rick needs fast taps)", async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator("#grid-verify")).toHaveCSS("touch-action", "manipulation");
  });

  test("lyric box is big enough that iPhones don't zoom in when you type", async ({ page }) => {
    await page.goto(URL);
    const size = await page.locator("#lyric-in").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(16);
  });
});

test.describe("no sneaking into the profile", () => {
  const PROFILE = "/html/profile.html";
  const onCaptcha = (page) => expect(page).toHaveURL(/\/html\/captcha\.html$/);
  const onProfile = (page) => expect(page).toHaveURL(/\/html\/profile\.html$/);

  test("typing the profile's address sends you to the captcha, before the profile ever shows", async ({ page }) => {
    // note in this tab's storage if the profile page ever got as far as building its page
    await page.addInitScript(() => {
      if (location.pathname.endsWith("/profile.html")) addEventListener("DOMContentLoaded", () => sessionStorage.setItem("profile-shown", "1"));
    });
    await page.goto(PROFILE);
    await onCaptcha(page);
    await expect(stage(page, "robot")).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem("profile-shown"))).toBeNull();
  });

  test("the redirect replaces the profile in history: Back goes where you came from, not into a loop", async ({ page }) => {
    await page.goto("/");
    await page.goto(PROFILE);
    await onCaptcha(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("/html/ on its own also goes to the captcha", async ({ page }) => {
    await page.goto("/html/");
    await onCaptcha(page);
    await expect(stage(page, "robot")).toBeVisible();
  });

  test("after playing, the profile opens directly, reloads included, for the rest of the tab", async ({ page }) => {
    await page.goto(URL);
    await playAll(page);
    await tick(page, 3500);
    await onProfile(page);
    await page.reload();
    await onProfile(page);
    await page.goto("/");
    await page.goto(PROFILE);
    await onProfile(page);
  });

  test("the 'I'm boring' link lets you in once: reload or come back and it's the captcha again", async ({ page }) => {
    await page.goto(URL);
    await passRobot(page);
    await page.getByRole("link", { name: /I'm boring/ }).click();
    await onProfile(page);
    await expect(page.locator("#project-list .project").first()).toBeAttached(); // really in, no bounce
    await page.reload();
    await onCaptcha(page);
    await expect(stage(page, "robot")).toBeVisible(); // not remembered as verified, not even "Welcome back"
    await page.goto(PROFILE);
    await onCaptcha(page);
  });

  test("'I'm boring' never counts as passing, even used over and over", async ({ page, context }) => {
    for (let i = 0; i < 3; i++) {
      await page.goto(URL);
      await page.getByRole("link", { name: /I'm boring/ }).click();
      await onProfile(page);
    }
    expect(await page.evaluate(() => localStorage.getItem("human"))).toBeNull();
    const other = await context.newPage();
    await other.goto(PROFILE);
    await expect(other).toHaveURL(/\/html\/captcha\.html$/);
  });

  test("finishing after an earlier 'I'm boring' visit lets you in for good", async ({ page }) => {
    await page.goto(URL);
    await page.getByRole("link", { name: /I'm boring/ }).click();
    await onProfile(page);
    await page.goto(URL);
    await playAll(page);
    await tick(page, 3500);
    await onProfile(page);
    await page.reload();
    await onProfile(page);
  });

  test("half a captcha doesn't count", async ({ page }) => {
    await page.goto(URL);
    await passRobot(page);
    await passGrid(page);
    await page.goto(PROFILE);
    await onCaptcha(page);
  });

  test("a different browser (or cleared site data) has to get past the captcha again", async ({ page, browser }) => {
    await page.goto(URL);
    await playAll(page);
    await tick(page, 3500);
    await onProfile(page);
    const fresh = await browser.newContext();
    const other = await fresh.newPage();
    await other.goto(PROFILE);
    await expect(other).toHaveURL(/\/html\/captcha\.html$/);
    await fresh.close();
  });

  test("storage blocked (privacy settings): we can't remember a pass, so the profile just opens, no redirect loop", async ({ page }) => {
    await page.addInitScript(() => {
      const no = () => { throw new DOMException("blocked", "SecurityError"); };
      Object.defineProperty(window, "sessionStorage", { get: no });
      Object.defineProperty(window, "localStorage", { get: no });
    });
    await page.goto(PROFILE);
    await onProfile(page);
    await expect(page.locator("#project-list .project").first()).toBeAttached();
  });
});
