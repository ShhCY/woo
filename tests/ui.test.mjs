import test from "node:test";
import assert from "node:assert/strict";
import { formatDate, formatDetailDate, shortDate } from "../js/utils/date.js";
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
  const root = new URL("../js/", import.meta.url);
  for (const name of readdirSync(root, { recursive: true }).filter((name) => name.endsWith(".js"))) {
    assert.doesNotMatch(readFileSync(new URL(name, root), "utf8"), /\b(?:alert|confirm)\s*\(/, name);
  }
});

test("规范索引可到达全部 UI 分册", () => {
  const docs = new URL("../docs/", import.meta.url);
  const index = readFileSync(new URL("UI设计规范.md", docs), "utf8");
  const files = readdirSync(new URL("UI/", docs)).filter((name) => name.endsWith(".md"));
  assert.ok(files.length >= 9);
  for (const file of files) assert.ok(index.includes("(UI/" + file + ")"), file);
});
