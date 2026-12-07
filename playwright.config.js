// Run: npm test   (live YouTube check only: npx playwright test --grep @live)
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests",
  use: { baseURL: "http://localhost:4173", locale: "en-US" }, // tests pick other languages themselves (tests/i18n.spec.js)
  // python's built-in server, but with a longer connection queue than its default of 5: with every worker loading
  // pages at once, the default refuses connections and tests fail at random
  webServer: {
    command: 'python -c "import http.server as h; h.ThreadingHTTPServer.request_queue_size = 128; h.test(h.SimpleHTTPRequestHandler, h.ThreadingHTTPServer, port=4173)"',
    url: "http://localhost:4173", reuseExistingServer: true,
  },
});
