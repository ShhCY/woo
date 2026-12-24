import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const build =
  process.env.GITHUB_SHA ||
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
export default defineConfig({
  base: "/woo/",
  plugins: [
    vue(),
    tailwind(),
    {
      name: "woo-release",
      transformIndexHtml() {
        return [
          {
            tag: "meta",
            attrs: { name: "woo-build", content: build },
            injectTo: "head-prepend",
          },
        ];
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ version, build }),
        });
      },
    },
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      manifest: false,
      injectRegister: false,
      injectManifest: {
        globPatterns: ["**/*.{html,js,css,svg,png,webmanifest}"],
        // Prevent a stale CDN response or an HTML error page entering the next precache.
        manifestTransforms: [
          async (entries) => ({
            manifest: entries.map((entry) => ({
              ...entry,
              integrity:
                "sha384-" +
                createHash("sha384")
                  .update(readFileSync(resolve("dist", entry.url)))
                  .digest("base64"),
            })),
          }),
        ],
      },
    }),
  ],
});
