// The real profile (profile.html): content rendered from js/data.js, embeds, and what happens when outside services fail.
const { test, expect } = require("@playwright/test");

const local = (url) => new URL(url).hostname === "localhost";

// Collect uncaught JS errors so every test can assert the page never crashed.
const watchErrors = (page) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
};

test("every list is rendered from data.js", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/profile.html");
  const n = await page.evaluate(() => ({
    stack: SITE.stack.length, projects: SITE.projects.length, stats: SITE.stats.length, videos: SITE.videos.length,
    sites: SITE.oldSites.length, socials: SITE.socials.length, support: SITE.support.length,
  }));
  await expect(page.locator("#stack-list li")).toHaveCount(n.stack);
  await expect(page.locator("#project-list .project")).toHaveCount(n.projects);
  await expect(page.locator("#stats-list .card")).toHaveCount(n.stats);
  await expect(page.locator("#video-list .video")).toHaveCount(n.videos);
  await expect(page.locator("#site-list .xp")).toHaveCount(n.sites);
  await expect(page.locator("#social-list li")).toHaveCount(n.socials);
  await expect(page.locator("#support-list li")).toHaveCount(n.support);
  await expect(page.locator("#quote picture")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("every nav link points at a section that exists", async ({ page }) => {
  await page.goto("/profile.html");
  for (const hash of await page.locator(".nav ul a").evaluateAll((as) => as.map((a) => a.hash))) {
    await expect(page.locator(hash), hash).toHaveCount(1);
  }
});

test("all outside services down (offline / company firewall): page still renders, no JS errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.route((url) => !local(url.href), (r) => r.abort("blockedbyclient"));
  await page.goto("/profile.html");
  await expect(page.locator("#project-list .project").first()).toBeVisible();
  await expect(page.locator("#about dl")).toBeAttached();
  expect(errors).toEqual([]);
});

test("YouTube blocked: clicking a video still swaps in the player and the plain link stays as a way out", async ({ page }) => {
  const errors = watchErrors(page);
  await page.route(/youtube|ytimg/, (r) => r.abort("blockedbyclient"));
  await page.goto("/profile.html");
  const first = page.locator("#video-list .video").first();
  await first.locator("button.play").click();
  await expect(first.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/.+autoplay=1/);
  await expect(first.locator("figcaption a")).toHaveAttribute("href", /^https:\/\/youtu\.be\//);
  expect(errors).toEqual([]);
});

test("old Wix sites load only on click, inside a sandbox that cannot redirect this page", async ({ page }) => {
  await page.route(/wixsite\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<p>old site</p>" }));
  await page.goto("/profile.html");
  const card = page.locator("#site-list .xp").first();
  await expect(card.locator("iframe")).toHaveCount(0);
  await card.locator(".xp-load").click();
  const frame = card.locator("iframe.site-frame");
  await expect(frame).toHaveCount(1);
  const sandbox = await frame.getAttribute("sandbox");
  expect(sandbox).toContain("allow-scripts");
  expect(sandbox).not.toContain("allow-top-navigation");
});

test("scrolling through the page reveals every animated block", async ({ page }) => {
  await page.goto("/profile.html");
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 300) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(30);
  }
  await expect.poll(() => page.locator("[data-reveal]:not(.in)").count()).toBe(0);
});

test("jumping straight to a nav section shows its content", async ({ page }) => {
  await page.goto("/profile.html");
  await page.locator('.nav a[href="#find-me"]').click();
  await expect(page.locator("#social-list li").first()).toHaveClass(/\bin\b/);
});

test("reduced motion: the terminal text is shown in full, not typed out", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/profile.html");
  await expect(page.locator(".term-body .out.hi")).toHaveText("open to collaborate ✦");
});

test("dark mode picks the dark stats cards", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route((url) => !local(url.href), (r) => r.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" }));
  await page.goto("/profile.html");
  const img = page.locator("#stats-list .card img").nth(1);
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((el) => el.currentSrc)).toContain("theme=dark");
});

test("phone screen: nothing sticks out sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/profile.html");
  // the hero blobs poke out on purpose and body clips them, so check what a user can actually do: scroll sideways
  await page.mouse.move(200, 400);
  await page.mouse.wheel(500, 0);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollX)).toBe(0);
});
