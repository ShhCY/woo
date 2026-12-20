import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
test("生产资源完整预缓存", () => {
  const sw = readFileSync("dist/sw.js", "utf8");
  for (const name of readdirSync("dist", { recursive: true, encoding: "utf8" }))
    if (/\.(png|svg|css|html|webmanifest|js)$/.test(name) && name !== "sw.js")
      assert.ok(sw.includes(name), name);
  const manifest = JSON.parse(
    readFileSync("dist/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.scope, "/woo/");
  assert.equal(manifest.id, manifest.scope);
});
