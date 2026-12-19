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

test("文档中的相对链接可访问",()=>{
  const root=new URL("../",import.meta.url)
  for(const file of ["README.md","AGENTS.md",...readdirSync(new URL("docs/",root)).filter(x=>x.endsWith(".md")).map(x=>"docs/"+x)]){
    const url=new URL(file,root)
    for(const [,link] of readFileSync(url,"utf8").matchAll(/\]\(([^)]+)\)/g)){
      if(!link.startsWith("http")&&!link.startsWith("#"))readFileSync(new URL(link,url))
    }
  }
})
