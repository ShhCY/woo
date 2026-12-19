import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  webServer: {
    command: "npx vite preview --port 4180",
    url: "http://localhost:4180/woo/",
  },
  use: { baseURL: "http://localhost:4180/woo/" },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROME },
      },
    },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
