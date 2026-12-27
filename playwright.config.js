// Run: npm test (offline, fast)   |   npm run test:live (live YouTube embed & GitHub README checks)
const { defineConfig } = require("@playwright/test");

const runLive = process.argv.some((a) => a.includes("@live"));

module.exports = defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  grepInvert: runLive ? undefined : /@live/,
  use: {
    baseURL: "http://127.0.0.1:4173",
    locale: "en-US", // tests pick other languages themselves (tests/i18n.spec.js)
  },
  webServer: {
    command: "node tests/server.js",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
