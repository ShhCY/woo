import { APP_VERSION } from "./js/config.js";
import { ASSETS } from "./js/pwa/assets.js";

const scope = self.registration.scope;
const prefix = "wuji:" + scope + ":";
const cacheName = prefix + "v" + APP_VERSION;
const home = new URL("index.html", scope).href;
const urls = new Set(ASSETS.map((path) => new URL(path, scope).href));

// GitHub Pages 或反向代理可能对缺失资源返回 200 + HTML。
async function download(url) {
  const response = await fetch(url, { cache: "reload", redirect: "error" });
  const type = response.headers.get("Content-Type") || "";
  const expected = {
    js: /javascript|ecmascript/i,
    css: /text\/css/i,
    html: /text\/html/i,
    svg: /image\/svg\+xml/i,
    png: /image\/png/i,
    webmanifest: /json|manifest|octet-stream/i,
  };
  if (!response.ok || !expected[url.split(".").pop()].test(type)) {
    throw new Error("无法缓存应用文件 " + url);
  }
  // Chromium 安装期限制并发请求。读取响应体后释放请求名额，再整体写入缓存。
  await response.clone().arrayBuffer();
  return [url, response];
}

async function installRelease() {
  // 先获取整组文件。任一请求失败就让安装失败，旧 worker 及其缓存继续服务。
  const files = await Promise.all(Array.from(urls, download));
  const cache = await caches.open(cacheName);
  await Promise.all(files.map(([url, response]) => cache.put(url, response)));
  await self.skipWaiting();
}

self.addEventListener("install", (event) => event.waitUntil(installRelease()));

async function activateRelease() {
  await self.clients.claim();
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
}

self.addEventListener("activate", (event) => event.waitUntil(activateRelease()));

async function serve(request, key) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(key);
  if (!cached) return fetch(request);
  if (key !== home) return cached;

  // 页面结构变化时，先更新完整版本，避免新 HTML 引用旧版本中不存在的模块。
  try {
    const response = await fetch(request, { cache: "no-cache", signal: AbortSignal.timeout?.(3500) });
    if (response.ok && !response.redirected) {
      if ((await response.clone().text()) === (await cached.clone().text())) return response;
      self.registration.update().catch(() => {});
    }
  } catch {
    // 离线或网络超时，使用当前完整版本。
  }
  return cached;
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  const key = url.href === scope ? home : url.href;
  if (urls.has(key)) event.respondWith(serve(event.request, key));
});
