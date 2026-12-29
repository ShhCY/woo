import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { extname } from "node:path";
import { DEFAULT_DB } from "../sample";

const mime: Record<string, string> = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
for (const broken of [false, true]) {
  test(
    broken
      ? "新版本资源损坏仍能离线启动旧版"
      : "跨窗口保护草稿，连续升级、回退及离线重启保留库存",
    async ({ page, context }) => {
      test.setTimeout(100000);
      const files = new Set(
        readdirSync("dist", { recursive: true, encoding: "utf8" }),
      );
      const info = JSON.parse(readFileSync("dist/version.json", "utf8"));
      let next =
        info.build === "a".repeat(40) ? "b".repeat(40) : "a".repeat(40);
      const render = (next: string) => {
        const html = readFileSync("dist/index.html", "utf8").replace(
          info.build,
          next,
        );
        const worker = readFileSync("dist/sw.js", "utf8").replace(
          /\{[^{}]*"url":"index\.html"[^{}]*\}/,
          (entry) =>
            JSON.stringify({
              ...JSON.parse(entry),
              revision: next,
              integrity:
                "sha384-" + createHash("sha384").update(html).digest("base64"),
            }),
        );
        expect(worker).toContain(next);
        return { html, worker };
      };
      let { html, worker } = render(next);
      let advertisedVersion = "9.9.9";
      let updated = false,
        requested = false;
      const server = createServer((req, res) => {
        const name =
          new URL(req.url!, "http://localhost").pathname.slice(5) ||
          "index.html";
        if (!files.has(name) || !mime[extname(name)]) {
          res.writeHead(404).end();
          return;
        }
        res.setHeader("Content-Type", mime[extname(name)]);
        res.setHeader("Cache-Control", "no-store");
        if (updated) {
          if (name === "index.html") {
            requested = true;
            res.end(broken ? "invalid" : html);
            return;
          }
          if (name === "version.json") {
            res.end(
              JSON.stringify({
                ...info,
                build: next,
                version: advertisedVersion,
              }),
            );
            return;
          }
          if (name === "sw.js") {
            res.end(worker);
            return;
          }
        }
        res.end(readFileSync("dist/" + name));
      });
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      try {
        const address = server.address();
        if (!address || typeof address === "string") throw Error();
        const url =
          "http://127.0.0.1:" + address.port + "/woo/#/systems/sys-home";
        await page.addInitScript((data) => {
          if (!localStorage.getItem("woo_inventory_storage_v1"))
            localStorage.setItem(
              "woo_inventory_storage_v1",
              JSON.stringify(data),
            );
        }, DEFAULT_DB);
        await page.goto(url);
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        await page.reload();
        const inventory = () =>
          page.evaluate(() => localStorage.getItem("woo_inventory_storage_v1"));
        const original = await inventory();
        expect(original).toBeTruthy();
        const draft = await context.newPage();
        await draft.goto(url);
        await draft.locator("#addItemBtn").click();
        await draft.locator("#itemName").fill("未保存草稿");
        await page.locator("#appSettings").click();
        updated = true;
        await page.locator("#checkUpdate").click();
        await expect(
          page.getByText(
            broken ? "更新失败，已保留当前版本" : "等待其他窗口完成操作",
            { exact: true },
          ),
        ).toBeVisible({ timeout: 15000 });
        await expect.poll(() => requested, { timeout: 15000 }).toBe(true);
        await expect
          .poll(
            () =>
              page.evaluate(async () => {
                const reg = await navigator.serviceWorker.ready;
                return reg.installing
                  ? "installing"
                  : reg.waiting
                    ? "waiting"
                    : "active";
              }),
            { timeout: 15000 },
          )
          .toBe(broken ? "active" : "waiting");
        await page.waitForTimeout(1800);
        await expect(draft.locator("#itemName")).toHaveValue("未保存草稿");
        const meta = page.locator('meta[name="woo-build"]');
        await expect(meta).toHaveAttribute("content", info.build);
        await draft.close();
        let expected = broken ? info.build : next;
        await expect(meta).toHaveAttribute("content", expected, {
          timeout: 20000,
        });
        await expect(page.locator("#addItemBtn")).toBeVisible();
        if (!broken) {
          advertisedVersion = info.version;
          for (const build of ["c".repeat(40), info.build]) {
            updated = build !== info.build;
            next = build;
            if (updated) ({ html, worker } = render(next));
            if (updated)
              await page.evaluate(() =>
                window.dispatchEvent(new Event("online")),
              );
            else {
              await page.locator("#appSettings").click();
              await page.locator("#checkUpdate").click();
              await expect(
                page.getByText("正在更新…", { exact: true }),
              ).toBeVisible();
              await expect(
                page.getByText("已是最新版本", { exact: true }),
              ).toHaveCount(0);
            }
            await expect(meta).toHaveAttribute("content", build, {
              timeout: 20000,
            });
            await expect(page.locator("#addItemBtn")).toBeVisible();
            await expect(page.getByText(/^已更新至/)).toHaveCount(0);
            expect(await inventory()).toBe(original);
            expected = build;
          }
        }
        await context.setOffline(true);
        await page.reload();
        await expect(meta).toHaveAttribute("content", expected);
        await expect(page.locator("#addItemBtn")).toBeVisible();
        expect(await inventory()).toBe(original);
      } finally {
        server.close();
        server.closeAllConnections();
      }
    },
  );
}

test("新版启动只提示一次，同版本、目标不符和普通重载保持安静", async ({
  page,
}) => {
  const { version, build } = JSON.parse(
    readFileSync("dist/version.json", "utf8"),
  );
  const initialCheck = page.waitForResponse("**/version.json");
  await page.goto("./#/");
  await initialCheck;
  const settings = page.locator("#appSettings");
  await expect(settings).toBeVisible();
  const success = page.getByText("已更新至 v" + version, { exact: true });
  await expect(success).toHaveCount(0);
  await settings.click();
  await page.locator("#checkUpdate").click();
  await expect(page.getByText("已是最新版本", { exact: true })).toBeVisible();
  await expect(
    page.locator('[data-sonner-toast][data-type="success"] [data-icon] svg'),
  ).toBeVisible();
  const previous = { version: "1.0.0", build: "0".repeat(40), target: build };
  for (const [marker, show] of [
    [previous, true],
    [null, false],
    [{ ...previous, version }, false],
    [{ ...previous, target: "1".repeat(40) }, false],
    [{}, true],
  ] as const) {
    if (marker)
      await page.evaluate(
        (record) => sessionStorage.setItem("woo_update_scroll", record),
        JSON.stringify({ ...marker, url: page.url(), top: 0 }),
      );
    await page.reload();
    await expect(settings).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => sessionStorage.getItem("woo_update_scroll")),
      )
      .toBeNull();
    if (show) await expect(success).toBeVisible();
    else await expect(success).toHaveCount(0);
  }
});
