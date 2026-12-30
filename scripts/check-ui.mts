import { globSync, readFileSync } from "node:fs";
import { parse } from "vue/compiler-sfc";
import postcss from "postcss";
import { dirname, join } from "node:path";
const files = globSync("src/**/*.{vue,ts,css}");
const errors: string[] = [];
const globalStyles = new Set(
  ["tokens", "theme", "base", "index"].map(
    (name) => "src/styles/" + name + ".css",
  ),
);
const tokens = new Set<string>();
const refs = new Map<string, string>();
for (const file of files) {
  const fail = (reason: string) => errors.push(file + " · " + reason);
  const text = readFileSync(file, "utf8");
  if (file.endsWith(".css") && !globalStyles.has(file))
    fail("全局样式须归入约定的四个文件");
  if (file.startsWith("src/components/ui/")) {
    for (const [, path] of text.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
      const dep = join(dirname(file), path);
      if (
        !dep.startsWith("src/components/ui/") &&
        !dep.startsWith("src/composables/")
      )
        fail("基础组件反向引用 " + path);
    }
  }
  if (
    file !== "src/app/components/feedback.ts" &&
    /import\s*\{[^}]*\btoast\b[^}]*\}\s*from\s*["']vue-sonner/.test(text)
  )
    fail("使用 showToast");
  if (file.endsWith(".ts")) continue;
  const vue = file.endsWith(".vue")
    ? parse(text, { filename: file }).descriptor
    : null;
  if (vue?.template)
    for (const [, key] of vue.template.content.matchAll(
      /["'](--[\w-]+)["']\s*:/g,
    ))
      tokens.add(key);
  if (
    vue?.template &&
    /<(?:select|textarea)\b/.test(vue.template.content) &&
    !file.startsWith("src/components/ui/")
  )
    fail("复用 Select 或 Textarea");
  for (const css of vue ? vue.styles.map((x) => x.content) : [text]) {
    const root = postcss.parse(css, { from: file });
    root.walkRules((r) => {
      if (/#[a-zA-Z]/.test(r.selector)) fail("样式不依赖 ID " + r.selector);
    });
    root.walkDecls((d) => {
      if (d.important && file !== "src/styles/base.css")
        fail("移除 !important");
      if (file !== "src/styles/tokens.css" && /#[\da-f]{3,8}\b/i.test(d.value))
        fail("颜色归入 tokens.css");
      if (d.prop.startsWith("--")) tokens.add(d.prop);
      for (const [, key] of d.value.matchAll(/var\((--[\w-]+)/g))
        refs.set(key, file);
    });
  }
}
for (const [key, file] of refs)
  if (!tokens.has(key) && !key.startsWith("--reka-"))
    errors.push(file + " · 未定义变量 " + key);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else console.log("UI 组件依赖与样式检查通过");
