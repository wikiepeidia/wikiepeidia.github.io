// Run: npm test (unit + browser + stress offline) | npm run test:unit | npm run test:live (@live YouTube & README parity)
const { defineConfig } = require("@playwright/test");

const runLive = process.argv.some((a) => a.includes("@live"));

module.exports = defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.js",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  grepInvert: runLive ? undefined : /@live/,
  use: {
    baseURL: "http://127.0.0.1:4173",
    locale: "en-US", // tests pick other languages themselves (tests/browser/i18n.spec.js)
  },
  webServer: {
    command: "node tests/server.js",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
