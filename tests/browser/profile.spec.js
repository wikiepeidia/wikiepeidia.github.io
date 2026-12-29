// The real profile (profile.html): content rendered from js/data.js, embeds, and what happens when outside services fail.
const { test, expect } = require("@playwright/test");
const { isLocal, offlineOutside, watchErrors, letIn, revealAll, PHONE } = require("../helpers");

// Opening the profile directly needs a pass from the captcha (tests/captcha.spec.js checks the gate itself).
// Default offline isolation prevents slow external requests (GitHub raw, Vercel, Shields, YouTube) from hanging tests.
test.beforeEach(async ({ page }) => {
  await offlineOutside(page);
  await letIn(page);
});

test("every list is rendered from data.js", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/html/profile.html");
  const n = await page.evaluate(() => {
    const items = (groups) => groups.reduce((sum, g) => sum + g.items.length, 0);
    return {
      tools: items(SITE.tools), toolGroups: SITE.tools.length, projects: SITE.projects.length, stats: SITE.stats.length,
      videos: SITE.videos.length, sites: SITE.oldSites.length, socials: items(SITE.socials), socialGroups: SITE.socials.length,
      support: SITE.support.length, games: items(SITE.games.groups), gameGroups: SITE.games.groups.length,
    };
  });
  await expect(page.locator("#stack-list .group")).toHaveCount(n.toolGroups);
  await expect(page.locator("#stack-list li")).toHaveCount(n.tools);
  await expect(page.locator("#project-list .project")).toHaveCount(n.projects);
  await expect(page.locator("#stats-list .card")).toHaveCount(n.stats);
  await expect(page.locator("#video-list .video")).toHaveCount(n.videos);
  await expect(page.locator("#site-list .xp")).toHaveCount(n.sites);
  await expect(page.locator("#social-list .group")).toHaveCount(n.socialGroups);
  await expect(page.locator("#social-list li")).toHaveCount(n.socials);
  await expect(page.locator("#support-list li")).toHaveCount(n.support);
  await expect(page.locator("#game-list .group")).toHaveCount(n.gameGroups + 1); // + the "currently playing" widget
  await expect(page.locator("#game-list li")).toHaveCount(n.games);
  await expect(page.locator("#quote picture")).toHaveCount(1);
  await expect(page.locator("#quote .ai-quote")).toHaveCount(1);
  await expect(page.locator("#bank img")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("ANSER lives in the ANSER-Logistics org; personal repos still point at github.com/wikiepeidia", async ({ page }) => {
  await page.goto("/html/profile.html");
  const anser = page.locator("#project-list .project", { hasText: "ANSER Logistics" });
  await expect(anser).toHaveAttribute("href", "https://github.com/ANSER-Logistics");
  await expect(anser.locator(".repo")).toHaveText("ANSER-Logistics");
  const shuffle = page.locator("#project-list .project", { hasText: "Files Shuffle Script" });
  await expect(shuffle).toHaveAttribute("href", "https://github.com/wikiepeidia/files-shuffle-script");
  await expect(page.locator('#project-list a[href="https://github.com/wikiepeidia/ANSER"]')).toHaveCount(0);
});

test("rank & streaks and readme pet cards link to the rank calculator, detailed stats, pet leaderboard and feed issue", async ({ page, context }) => {
  const RANK = "https://wikiepeidia.github.io/wikiepeidia/";
  const DETAILS = "https://wikiepeidia.github.io/wikiepeidia/details.html";
  const LEADERBOARD = "https://wikiepeidia.github.io/wikiepeidia/leaderboard/";
  await context.route((url) => !isLocal(url), (r) => r.abort());
  await context.route("https://wikiepeidia.github.io/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>sub-app</title>" }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/html/profile.html");

  const rankCard = page.locator("#stats-list .card", { hasText: "rank & streaks" });
  const rankLink = rankCard.getByRole("link", { name: "What's your rank? Try your own username" });
  const detailsLink = rankCard.getByRole("link", { name: "Your detailed stats" });
  await expect(rankLink).toHaveAttribute("href", RANK);
  await expect(detailsLink).toHaveAttribute("href", DETAILS);

  const petCard = page.locator("#stats-list .card", { hasText: "readme pet" });
  await expect(petCard.locator("img")).toHaveAttribute("src", /pet-output\/images\/pet\.svg$/);
  const lbLink = petCard.getByRole("link", { name: "Pet leaderboard" });
  const feedLink = petCard.getByRole("link", { name: "Feed the pet" });
  await expect(lbLink).toHaveAttribute("href", LEADERBOARD);
  await expect(feedLink).toHaveAttribute("href", /^https:\/\/github\.com\/wikiepeidia\/wikiepeidia\/issues\/new\?title=pet%3A\+feed/);

  for (const link of [rankLink, detailsLink, lbLink, feedLink]) {
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44); // thumb-sized
  }

  for (const [link, url] of [[rankLink, RANK], [detailsLink, DETAILS], [lbLink, LEADERBOARD]]) {
    const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
    await expect(tab).toHaveURL(url);
    await tab.close();
  }
  const [tab] = await Promise.all([context.waitForEvent("page"), rankLink.press("Enter")]);
  await expect(tab).toHaveURL(RANK);
  await tab.close();
});

test("every nav link points at a section that exists", async ({ page }) => {
  await page.goto("/html/profile.html");
  for (const hash of await page.locator(".nav ul a").evaluateAll((as) => as.map((a) => a.hash))) {
    await expect(page.locator(hash), hash).toHaveCount(1);
  }
});

test("all outside services down (offline / company firewall): page still renders, no JS errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/html/profile.html");
  await expect(page.locator("#project-list .project").first()).toBeVisible();
  await expect(page.locator("#about dl")).toBeAttached();
  expect(errors).toEqual([]);
});

test("YouTube blocked: clicking a video still swaps in the player and the plain link stays as a way out", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/html/profile.html");
  const first = page.locator("#video-list .video").first();
  await first.locator("button.play").click();
  await expect(first.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/.+autoplay=1/);
  await expect(first.locator("figcaption a")).toHaveAttribute("href", /^https:\/\/youtu\.be\//);
  expect(errors).toEqual([]);
});

test("old Wix sites load only on click, inside a sandbox that cannot redirect this page", async ({ page }) => {
  await page.route(/wixsite\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<p>old site</p>" }));
  await page.goto("/html/profile.html");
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
  await page.goto("/html/profile.html");
  await revealAll(page);
  await expect.poll(() => page.locator("[data-reveal]:not(.in)").count()).toBe(0);
});

test("jumping straight to a nav section shows its content", async ({ page }) => {
  await page.goto("/html/profile.html");
  await page.locator('.nav a[href="#find-me"]').click();
  await expect(page.locator("#social-list li").first()).toHaveClass(/\bin\b/);
});

test("reduced motion: the terminal text is shown in full immediately with zero animation delay", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/html/profile.html");
  await expect(page.locator(".term-body .out.hi")).toHaveText("open to collaborate ✦");
  await expect(page.locator(".term-wrap")).toHaveCSS("animation-delay", "0s");
});

// Every picture with a light and a dark version (graphs, quote, bank QR) must follow the visitor's theme.
for (const scheme of ["light", "dark"]) {
  test(`${scheme} theme: every two-version picture shows the ${scheme} one`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.route((url) => !isLocal(url), (r) => r.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" }));
    await page.goto("/html/profile.html");
    const pictures = page.locator("picture:has(source)");
    expect(await pictures.count()).toBeGreaterThanOrEqual(4); // pacman, activity graph, quote, bank
    for (const pic of await pictures.all()) {
      await pic.scrollIntoViewIfNeeded(); // they are lazy-loaded
      const { dark, light } = await pic.evaluate((p) => ({ dark: p.querySelector("source").srcset, light: p.querySelector("img").src }));
      await expect.poll(() => pic.evaluate((p) => p.querySelector("img").currentSrc)).toBe(scheme === "dark" ? dark : light);
    }
  });
}

test("the README pieces are all here: graphs, pet, AI quote, grouped tools and socials, bank QR", async ({ page }) => {
  await page.goto("/html/profile.html");
  const srcs = await page.locator("#stats-list img").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src")));
  for (const piece of ["metrics-overview.svg", "metrics-activity.svg", "metrics-wakatime.svg", "pet.svg", "pacman-contribution-graph", "activity-graph"]) {
    expect(srcs.some((s) => s.includes(piece)), piece).toBe(true);
  }
  await expect(page.locator("#quote .ai-quote")).toHaveAttribute("src", /ai-quote-output\/images\/ai-quote\.svg$/);
  await expect(page.locator("#stack-list h3")).toContainText(["Frontend", "Backend", "AI tools", "Operating systems"]);
  await expect(page.locator("#social-list h3")).toHaveText(["Social media", "Video & streaming", "Developer profiles"]);
  await expect(page.locator("#social-list a", { hasText: "Instagram" })).toHaveAttribute("href", "https://instagram.com/pham.theminh");
  await expect(page.locator("#bank a")).toHaveAttribute("href", /images\/bank\.jpg$/);
});

test("synced with the README: crossed-out tools say 'rarely used', new ones are in", async ({ page }) => {
  await page.goto("/html/profile.html");
  const RARE = ["Lua", "Make.com", "Android Studio", "Ollama", "VirtualBox", "Nobara Linux", "PixelExperience",
    "crDroid", "LineageOS", "iOS", "iPadOS"];
  const rare = await page.locator("#stack-list li:has(.rare) a").evaluateAll((as) => as.map((a) => a.firstChild.nextSibling.textContent));
  expect(rare).toEqual(RARE);
  for (const name of RARE) {
    await expect(page.locator("#stack-list a", { hasText: name }).first().locator("img")).toHaveAttribute("src", /-rare(-tile)?\.(svg|png)$/);
  }
  await expect(page.locator("#stack-list a", { hasText: "Rust" })).toHaveText("Rust");
  await expect(page.locator("#stack-list a", { hasText: "Rust" }).locator("img")).toHaveAttribute("src", /\/rust-tile\.svg$/);
  await expect(page.locator("#stack-list a", { hasText: "Lua" })).toHaveText("Luararely used"); // screen readers hear it too
  await expect(page.locator("#stack .legend")).toContainText("I know it, but rarely use it");
  for (const name of ["Playwright", "QEMU"]) await expect(page.locator("#stack-list a", { hasText: name })).toHaveCount(1);
  const dev = page.locator("#stack-list .group", { has: page.locator("h3", { hasText: "Development tools" }) });
  await expect(dev.locator("a")).toHaveText(["VS Code", "Git", "Android Studiorarely used"]);
  await expect(page.locator("#social-list a", { hasText: "Roblox" })).toHaveAttribute("href", "https://www.roblox.com/users/186311650/profile");
});

// Needs the internet (run via `npm run test:live`). Fails as soon as github.com/wikiepeidia/wikiepeidia README changes.
test("@live tools, socials and games match the GitHub profile README exactly", async ({ page }) => {
  const res = await page.request.get("https://raw.githubusercontent.com/wikiepeidia/wikiepeidia/main/README.md").catch(() => null);
  test.skip(!res || !res.ok(), "GitHub is not reachable from here");
  const md = (await res.text()).replace(/\r\n/g, "\n");
  const unescape = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
  const table = (title) => {
    const section = md.split("\n## ").find((x) => x.startsWith(title));
    return [...section.matchAll(/<tr><th[^>]*>(.*?)<\/th><td[^>]*>(.*?)<\/td><\/tr>/gs)]
      .map(([, th, td]) => ({
        group: unescape(th),
        items: [...td.matchAll(/<a href="([^"]+)"><img ([^>]*)><\/a>/g)].map(([, href, attrs]) => {
          const a = Object.fromEntries([...attrs.matchAll(/(\w+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
          const src = a.src.startsWith("http") ? a.src : `https://raw.githubusercontent.com/wikiepeidia/wikiepeidia/main/${a.src}`;
          return [unescape(a.alt).replace(/ \(rarely used\)$/, ""), unescape(href), src, / \(rarely used\)$/.test(a.alt)];
        }),
      }))
      .filter((g) => g.items.length);
  };
  await page.goto("/html/profile.html");
  const ours = await page.evaluate(() => {
    const flat = (groups) => groups.map(({ group, items }) => ({
      group, items: items.map(([name, url, icon, flags = ""]) => [name, url, icon, flags.split(" ").includes("rare")]),
    }));
    return { tools: flat(SITE.tools), socials: flat(SITE.socials), games: flat(SITE.games.groups) };
  });
  expect(ours.tools).toEqual(table("Languages and tools"));
  expect(ours.socials).toEqual(table("Socials"));
  expect(ours.games).toEqual(table("Games"));
});

test("Games: 'currently playing' is a crashed widget, and Retry just fails a different way", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/html/profile.html");
  await expect(page.locator("#game-list h3")).toHaveText(["Currently playing", "Developing", "Sandbox playground", "Nostalgic"]);
  await expect(page.locator(".now-playing pre")).toContainText("{{ game.title }}</h4>");
  await expect(page.locator(".now-playing pre")).toContainText("</dvi");
  const ERRORS = await page.evaluate(() => SITE.games.errors);
  const first = await page.locator("#game-error").textContent();
  expect(ERRORS).toContain(first);
  await expect(page.locator(".crash")).toHaveAttribute("role", "status"); // screen readers hear each new error
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.locator("#game-error")).toHaveText("Retrying…");
  await expect(page.locator("#game-error")).not.toHaveText("Retrying…");
  const second = await page.locator("#game-error").textContent();
  expect(ERRORS).toContain(second);
  expect(second).not.toBe(first);
  await expect(page.locator(".crash *:not(span)")).toHaveCount(0);
  await expect(page.locator("#game-list a", { hasText: "Bee Swarm Simulator" })).toHaveCount(1);
  await expect(page.locator("#game-list a", { hasText: "Scratch" })).toContainText("rarely used");
  expect(errors).toEqual([]);
});

test.describe("phone touch targets", () => {
  test.use(PHONE);

  test("Retry button and native #lang-select itself are thumb-sized (>= 44px) and fit without overflow", async ({ page }) => {
    await page.goto("/html/profile.html");
    const retryBox = await page.getByRole("button", { name: "Retry" }).boundingBox();
    expect(Math.min(retryBox.width, retryBox.height)).toBeGreaterThanOrEqual(44);
    // check the interactive <select> itself (not just the .lang-box wrapper) covers the full >= 44px tap target
    const selectBox = await page.locator("#lang-select").boundingBox();
    expect(selectBox.height).toBeGreaterThanOrEqual(44);
    expect(selectBox.width).toBeGreaterThanOrEqual(44);
    expect(selectBox.x + selectBox.width).toBeLessThanOrEqual(PHONE.viewport.width + 0.5);
  });
});

test("dark theme: icons drawn for light backgrounds get a light plate, the rest don't", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/html/profile.html");
  const n8n = page.locator("#stack-list a", { hasText: "n8n" }).locator("img");
  await expect(n8n).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.locator("#stack-list a", { hasText: "Python" }).locator("img")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(n8n).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("every tool and social is a real link that opens in a new tab", async ({ page }) => {
  await page.goto("/html/profile.html");
  const attrs = await page.locator("#stack-list a, #social-list a, #game-list a").evaluateAll((as) =>
    as.map((a) => ({ href: a.getAttribute("href"), target: a.getAttribute("target") }))
  );
  expect(attrs.length).toBeGreaterThan(50);
  for (const { href, target } of attrs) {
    expect(href).toMatch(/^https:\/\//);
    expect(target).toBe("_blank");
  }
});

test("phone screen: nothing sticks out sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/html/profile.html");
  await page.mouse.move(200, 400);
  await page.mouse.wheel(500, 0);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollX)).toBe(0);
});

test("lives in html/ now: every local file (css, js, avatar) still loads, nothing 404s", async ({ page }) => {
  const broken = [];
  page.on("response", (r) => isLocal(r.url()) && r.status() >= 400 && broken.push(`${r.status()} ${r.url()}`));
  await page.goto("/html/profile.html");
  await expect(page.locator("#project-list .project").first()).toBeAttached(); // js ran
  expect(await page.locator("body").evaluate((b) => getComputedStyle(b).margin)).toBe("0px"); // css applied
  expect(await page.locator(".avatar").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  expect(broken).toEqual([]);
});
