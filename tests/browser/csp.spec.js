// Strict Content-Security-Policy verification: proves zero inline <script> / on* handlers across all four HTML pages.
const { test, expect } = require("@playwright/test");
const { isLocal, setupHome, offlineOutside, watchErrors, letIn } = require("../helpers");

const STRICT_SCRIPT_CSP = "script-src 'self'; object-src 'none'";

const enforceStrictCsp = async (page) => {
  const violations = [];
  await page.exposeFunction("__reportCsp", (v) => violations.push(v));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      window.__reportCsp(`${e.violatedDirective} blocked ${e.blockedURI || "inline"}`);
    });
  });
  await page.route((url) => isLocal(url) && (/\/$/.test(url.pathname) || url.pathname.endsWith(".html")), async (route) => {
    const resp = await route.fetch();
    const headers = { ...resp.headers(), "content-security-policy": STRICT_SCRIPT_CSP };
    await route.fulfill({ response: resp, headers });
  });
  return violations;
};

test.describe("strict CSP (script-src 'self') across all HTML pages", () => {
  test("homepage (/): renders parody ads, visitor counter, and video controls with zero CSP violations", async ({ page }) => {
    const errors = watchErrors(page);
    await setupHome(page, { counter: 1337 });
    const violations = await enforceStrictCsp(page);

    await page.goto("/");
    await expect(page.locator("#ads[data-ready]")).toBeAttached();
    await expect(page.locator("#ads .ad").first()).toBeVisible();
    await expect(page.locator("#visits")).toBeVisible();
    await page.locator("#sound").click();
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("rickCAPTCHA (/html/captcha.html): runs games and grid fallback with zero CSP violations", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page);
    const violations = await enforceStrictCsp(page);

    await page.goto("/html/captcha.html");
    await expect(page.locator('[data-stage="robot"]')).toBeVisible();
    await page.evaluate(() => go("grid"));
    await expect(page.locator("#grid .tile")).toHaveCount(9);
    // broken poster images must be cleaned by the capture-phase error listener, never inline onerror
    await expect(page.locator("#grid .tile img")).toHaveCount(0);
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("profile (/html/profile.html): boots gate, renders SITE lists and language switcher with zero CSP violations", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page);
    await letIn(page);
    const violations = await enforceStrictCsp(page);

    await page.goto("/html/profile.html");
    await expect(page.locator("#lang-select")).toBeVisible();
    await expect(page.locator("#stack-list li").first()).toBeAttached();
    await expect(page.locator("#project-list .project").first()).toBeAttached();
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("/html/index.html: redirects to captcha.html under strict CSP", async ({ page }) => {
    const errors = watchErrors(page);
    await offlineOutside(page);
    const violations = await enforceStrictCsp(page);

    await page.goto("/html/");
    await expect(page).toHaveURL(/\/html\/captcha\.html$/);
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });
});
