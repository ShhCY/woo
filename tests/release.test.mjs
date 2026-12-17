import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { ASSETS } from "../js/pwa/assets.js";
import { APP_VERSION } from "../js/config.js";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("离线清单覆盖页面、全部模块、样式和图标", () => {
  const paths = ["index.html", "manifest.webmanifest"];
  for (const dir of ["assets", "css", "js"]) {
    const files = readdirSync(new URL("../" + dir + "/", import.meta.url), { recursive: true });
    for (const file of files) {
      const path = dir + "/" + file.replaceAll("\\", "/");
      // 清单本身由 Service Worker 模块加载，不属于页面资源。
      if (path !== "js/pwa/assets.js" && /\.(css|js|png|svg)$/.test(path)) paths.push(path);
    }
  }
  assert.deepEqual([...ASSETS].sort(), paths.sort());
  const shell = read("index.html");
  for (const match of shell.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
    assert.ok(ASSETS.includes(match[1]), match[1]);
  }
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.start_url, "./index.html");
  for (const icon of manifest.icons) assert.ok(ASSETS.includes(icon.src.slice(2)), icon.src);
});

test("静态模块均可达，导入图没有循环或未收录的本地模块", () => {
  const seen = new Set();
  function visit(path, chain) {
    assert.ok(!chain.includes(path), [...chain, path].join(" -> "));
    if (seen.has(path)) return;
    seen.add(path);
    for (const [, specifier] of read(path).matchAll(/^import\s+(?:[^;]*?\s+from\s+)?["']([^"']+)["']/gm)) {
      assert.match(specifier, /^\.\.?\//);
      const next = new URL(specifier, "https://test.invalid/wuji/" + path);
      assert.ok(next.pathname.startsWith("/wuji/"), specifier);
      visit(next.pathname.slice(6), [...chain, path]);
    }
  }
  visit("js/main.js", []);
  visit("sw.js", []);
  assert.deepEqual(seen, new Set([...ASSETS.filter((s) => s.endsWith(".js")), "sw.js", "js/pwa/assets.js"]));
  assert.ok(read("CHANGELOG.md").includes("v" + APP_VERSION));
});
