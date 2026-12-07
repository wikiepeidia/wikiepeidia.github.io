// Run: npm test   (live YouTube check only: npx playwright test --grep @live)
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests",
  use: { baseURL: "http://localhost:4173" },
  webServer: { command: "python -m http.server 4173", url: "http://localhost:4173", reuseExistingServer: true },
});
