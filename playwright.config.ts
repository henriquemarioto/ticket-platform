import { defineConfig, devices } from "@playwright/test";
import { databaseUrl } from "./tests/e2e/database";

const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 180_000,
  // As rotas compilam sob demanda no servidor de desenvolvimento.
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    storageState: {
      cookies: [],
      origins: [
        { origin: baseURL, localStorage: [{ name: "portfolio-notice-seen", value: "1" }] },
      ],
    },
    actionTimeout: 30_000,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npx prisma migrate deploy && npx next dev -p 3100",
    url: `${baseURL}/login`,
    reuseExistingServer: true,
    timeout: 180_000,
    // Definidas aqui para prevalecerem sobre o .env, que pode apontar para a nuvem.
    env: {
      APP_ENV: "test",
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
      AUTH_SECRET: "e2e-auth-secret-super-secure-key-32-chars-long",
      QR_HMAC_SECRET: "e2e-qr-hmac-secret-super-secure-key-32-chars",
      TMDB_API_KEY: "",
      TICKETMASTER_API_KEY: "",
    },
  },
});
