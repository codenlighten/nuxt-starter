import { defineConfig, devices } from "@playwright/test";

// Runs the shared suite against this starter's production build on 127.0.0.1:PORT.
const PORT = Number(process.env.PORT ?? 3102);

export default defineConfig({
  testDir: "tests/e2e",
  workers: 4,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `HOST=127.0.0.1 PORT=${PORT} node .output/server/index.mjs`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
