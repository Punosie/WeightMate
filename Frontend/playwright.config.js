import { defineConfig, devices } from "@playwright/test";

const local = !process.env.CI;
// Needs the emulators: `docker compose up -d --wait` in the repository root
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 2,
  expect: { timeout: 12_000 },
  timeout: 60_000,
  retries: local ? 0 : 1,
  reporter: local ? "list" : [["github"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:4173", channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    { command: "node index.js", cwd: "../Backend", url: "http://localhost:5000/health", reuseExistingServer: local },
    { command: "npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173", reuseExistingServer: local },
  ],
});
