import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDate,
  formatDetailDate,
  shortDate,
} from "../src/app/utils/date.ts";
import { readFileSync, readdirSync } from "node:fs";

test("日期使用本地日历、补零、24 小时和统一空值", () => {
  const date = new Date(2026, 0, 8, 0, 5);
  assert.equal(formatDate(date), "2026/01/08");
  assert.equal(formatDetailDate(date), "2026/01/08 00:05");
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  assert.equal(shortDate(yesterday), "昨天");
  for (const format of [formatDate, shortDate, formatDetailDate]) {
    assert.equal(format("invalid"), "—");
    assert.equal(format(null), "—");
  }
});

test("应用模块使用站内反馈和确认", () => {
  const root = new URL("../src/app/", import.meta.url);
  for (const name of readdirSync(root, {
    recursive: true,
    encoding: "utf8",
  }).filter((name) => name.endsWith(".ts"))) {
    assert.doesNotMatch(
      readFileSync(new URL(name, root), "utf8"),
      /\b(?:alert|confirm)\s*\(/,
      name,
    );
  }
});

test("文档中的相对链接可访问", () => {
  const root = new URL("../", import.meta.url);
  for (const file of [
    "README.md",
    "AGENTS.md",
    ...readdirSync(new URL("docs/", root))
      .filter((x) => x.endsWith(".md"))
      .map((x) => "docs/" + x),
  ]) {
    const url = new URL(file, root);
    for (const [, link] of readFileSync(url, "utf8").matchAll(
      /\]\(([^)]+)\)/g,
    )) {
      if (!link.startsWith("http") && !link.startsWith("#"))
        readFileSync(new URL(link, url));
    }
  }
});
test("业务源码只使用 TypeScript 和 Vue 模板", () => {
  const root = new URL("../src/", import.meta.url);
  for (const name of readdirSync(root, { recursive: true, encoding: "utf8" })) {
    assert.doesNotMatch(name, /\.[cm]?jsx?$/);
    if (!/\.(ts|vue)$/.test(name)) continue;
    const source = readFileSync(new URL(name, root), "utf8");
    if (name.endsWith(".vue"))
      assert.match(source, /<script setup lang="ts">/, name);
    assert.doesNotMatch(
      source,
      /\.innerHTML\s*=|v-html\b|@ts-(?:ignore|nocheck)/,
      name,
    );
  }
  const config = JSON.parse(
    readFileSync(new URL("../tsconfig.json", root), "utf8"),
  );
  assert.equal(config.compilerOptions.allowJs, false);
  assert.equal(config.compilerOptions.strict, true);
});
