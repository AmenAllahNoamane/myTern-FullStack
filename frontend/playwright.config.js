import { defineConfig, devices } from "@playwright/test"

// Tests de bout en bout sur l'API simulée (src/api/mock) : aucun backend,
// aucune base de données. Port dédié pour ne pas gêner le serveur de dev (8443).
const PORT = 5174

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "fr-FR",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { VITE_USE_MOCK: "true" },
  },
})
