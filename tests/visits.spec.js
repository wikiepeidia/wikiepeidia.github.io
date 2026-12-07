// The global visitor counter on the homepage (js/visits.js): one shared number from Abacus, rolling up like an odometer.
const { test, expect } = require("@playwright/test");
const path = require("path");
const { AD_APIS, COUNTER, WIX_VIDEO, TINY, PHONE, fakeYouTube } = require("./helpers");

const ROOT = path.join(__dirname, "..");
const SITE = "https://wikiepeidia.github.io/";
const box = (page) => page.locator("#visits");

// answer the counter with `value` and remember every URL it was asked
const fakeCounter = async (page, value = 1337) => {
  const asked = [];
  await page.route(COUNTER, (r) => { asked.push(r.request().url()); return r.fulfill({ json: { value } }); });
  return asked;
};
// the digits as they end up on screen: each strip lands on row --n, and rows 10-19 are 0-9 again
const shown = (page) => page.locator("#visits .odo-s").evaluateAll((s) => s.map((el) => el.style.getPropertyValue("--n") % 10).join(""));
// open the page as if it were the real site, served from this folder
const openLive = async (page) => {
  await page.route(/^https:\/\/wikiepeidia\.github\.io\//, (r) => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname);
    return r.fulfill({ path: path.join(ROOT, p === "/" ? "index.html" : p) });
  });
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
  await page.goto(SITE);
};

test.beforeEach(async ({ page }) => {
  await page.route(WIX_VIDEO, (r) => r.abort());
  await page.route(AD_APIS, (r) => r.abort());
  await page.route("**/assets/rickroll.mp4", (r) => r.fulfill({ path: TINY, contentType: "video/mp4" }));
  await fakeYouTube(page);
});

test("shows the shared number as six odometer digits, and screen readers hear it", async ({ page }) => {
  await fakeCounter(page, 1337);
  await page.goto("/");
  await expect(box(page)).toBeVisible();
  await expect(page.locator("#visits .odo-d")).toHaveCount(6);
  await expect(page.locator("#visits .sr")).toHaveText("How many people got rickrolled since 31/8/2020: 1,337");
  await expect(page.locator("#visits .visits-label")).toHaveText("HOW MANY AMOUNT OF PEOPLE GOT RICKROLLED since 31/8/2020");
  await expect(page.locator("#visits .odo")).toHaveAttribute("aria-hidden", "true"); // no "0 1 2 3..." read out
});

test("the digits roll up only once the counter is on screen", async ({ page }) => {
  await fakeCounter(page, 1337);
  await page.goto("/");
  await expect(box(page)).toBeVisible();
  await page.waitForTimeout(300);
  await expect(box(page)).not.toHaveAttribute("data-rolled"); // it's far below the fold
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page)).toHaveAttribute("data-rolled", "");
  expect(await shown(page)).toBe("001337");
  // it really animates, and the right-hand digits spin longest
  const times = await page.locator("#visits .odo-s").evaluateAll((s) => s.map((el) => parseFloat(getComputedStyle(el).transitionDuration)));
  expect(times[0]).toBeGreaterThan(0);
  expect(times[5]).toBeGreaterThan(times[0]);
});

test("ends on the right digits, read off the screen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // no waiting for the spin
  await fakeCounter(page, 908172);
  await page.goto("/");
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page)).toHaveAttribute("data-rolled", "");
  // the digit sitting inside each window is the one showing
  const seen = await page.locator("#visits .odo-d").evaluateAll((ds) => ds.map((d) => {
    const win = d.getBoundingClientRect(), s = d.firstChild, row = s.getBoundingClientRect().height / 20;
    return s.textContent.split("\n")[Math.round((win.top - s.getBoundingClientRect().top) / row)];
  }).join(""));
  expect(seen).toBe("908172");
});

test("more than a million visitors just grows a digit", async ({ page }) => {
  await fakeCounter(page, 12345678);
  await page.goto("/");
  await box(page).scrollIntoViewIfNeeded();
  await expect(box(page)).toHaveAttribute("data-rolled", "");
  expect(await shown(page)).toBe("12345678");
  await expect(page.locator("#visits .sr")).toHaveText("How many people got rickrolled since 31/8/2020: 12,345,678");
});

test("a local copy only reads the number, it never adds a visit", async ({ page }) => {
  const asked = await fakeCounter(page);
  await page.goto("/");
  await expect(box(page)).toBeVisible();
  expect(asked).toEqual(["https://abacus.jasoncameron.dev/get/wikiepeidia-github-io/visits"]);
});

test("on the real site every page load counts once, refreshes included, and sends nothing about the visitor", async ({ page }) => {
  const asked = await fakeCounter(page);
  await openLive(page);
  await expect(box(page)).toBeVisible();
  await page.reload();
  await expect(box(page)).toBeVisible();
  const HIT = "https://abacus.jasoncameron.dev/hit/wikiepeidia-github-io/visits"; // no query string, no IDs
  expect(asked).toEqual([HIT, HIT]);
});

test.describe("the counter service misbehaves: no counter, and the page is fine", () => {
  const cases = {
    "blocked by the network": (r) => r.abort("blockedbyclient"),
    "server error": (r) => r.fulfill({ status: 500, body: "oops" }),
    "not JSON": (r) => r.fulfill({ contentType: "text/html", body: "<h1>Blocked by your school</h1>" }),
    "no number": (r) => r.fulfill({ json: { exists: false } }),
    "a negative number": (r) => r.fulfill({ json: { value: -1 } }),
    "a fraction": (r) => r.fulfill({ json: { value: 1.5 } }),
    "a number as text": (r) => r.fulfill({ json: { value: "1337" } }),
    "markup instead of a number": (r) => r.fulfill({ json: { value: "<img src=x onerror=alert(1)>" } }),
  };
  for (const [name, answer] of Object.entries(cases)) {
    test(name, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      let asked = false;
      await page.route(COUNTER, (r) => { asked = true; return answer(r); });
      await page.goto("/");
      await expect.poll(() => asked).toBe(true);
      await page.waitForTimeout(300);
      await expect(box(page)).toBeHidden();
      await expect(page.locator("#visits img")).toHaveCount(0);
      await expect(page.getByRole("link", { name: "View my real profile" })).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test("a counter that never answers is given up on", async ({ page }) => {
    await page.clock.install();
    let aborted = false;
    page.on("requestfailed", (q) => COUNTER.test(q.url()) && (aborted = true));
    await page.route(COUNTER, () => {}); // never answers
    await page.goto("/");
    await page.clock.runFor(6500);
    await expect.poll(() => aborted).toBe(true);
    await expect(box(page)).toBeHidden();
  });
});

test("reduced motion: the number is just there, no spinning", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fakeCounter(page);
  await page.goto("/");
  await box(page).scrollIntoViewIfNeeded();
  await expect(page.locator("#visits .odo-s").first()).toHaveCSS("transition-duration", "0s");
});

test.describe("phone", () => {
  test.use(PHONE);

  test("fits the screen without scrolling sideways", async ({ page }) => {
    await fakeCounter(page, 12345678);
    await page.goto("/");
    await box(page).scrollIntoViewIfNeeded();
    const b = await page.locator("#visits .odo").boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
