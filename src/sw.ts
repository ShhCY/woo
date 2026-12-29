import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  matchPrecache,
} from "workbox-precaching";
import { registerRoute } from "workbox-routing";
type Tab = {
  id: string;
  url: string;
  postMessage: (data: unknown, transfer: Transferable[]) => void;
};
declare const self: {
  __WB_MANIFEST: { url: string; revision: string | null }[];
  registration: { scope: string };
  clients: {
    claim: () => Promise<void>;
    matchAll: (options: {
      type: "window";
      includeUncontrolled: true;
    }) => Promise<Tab[]>;
  };
  skipWaiting: () => Promise<void>;
  addEventListener: (
    type: "message" | "activate",
    fn: (
      event: MessageEvent & { waitUntil: (p: Promise<unknown>) => void },
    ) => void,
  ) => void;
};
const scope = self.registration.scope;
const index = new URL("index.html", scope).href;
// Only return a network document when its entry points match this complete precache.
registerRoute(
  ({ url, request }) =>
    (request.mode === "navigate" || url.href === index) &&
    [index, scope].includes(url.origin + url.pathname),
  async () => {
    const cached = await matchPrecache(index);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const fresh = await fetch(index, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (
        fresh.ok &&
        fresh.headers.get("content-type")?.includes("text/html") &&
        (!cached ||
          (await fresh.clone().text()) === (await cached.clone().text()))
      )
        return fresh;
    } catch {
      /* offline or timed out */
    } finally {
      clearTimeout(timeout);
    }
    return cached ?? Response.error();
  },
);
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

async function windows() {
  const tabs = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  return tabs.filter((c) => c.url.startsWith(scope));
}
// Only an explicit true is a vote to activate. Older windows answer true or false.
type Vote = true | "transient" | "busy" | "unresponsive";
function idle(tab: Tab) {
  return new Promise<Vote>((resolve) => {
    const channel = new MessageChannel();
    function finish(value: Vote) {
      clearTimeout(timer);
      channel.port1.close();
      resolve(value);
    }
    const timer = setTimeout(() => finish("unresponsive"), 2500);
    channel.port1.onmessage = (e) =>
      finish(e.data === true || e.data === "transient" ? e.data : "busy");
    tab.postMessage({ type: "woo-idle" }, [channel.port2]);
  });
}
let approved = false;
self.addEventListener("activate", (event) => {
  if (approved) event.waitUntil(self.clients.claim());
});
async function activate(build: string) {
  const html = await (await matchPrecache(index))?.text();
  if (!html?.includes('name="woo-build" content="' + build + '"'))
    return "mismatch";
  const tabs = await windows();
  if (!tabs.length) return false;
  const votes = await Promise.all(tabs.map(idle));
  if (votes.includes("busy")) return "busy";
  if (votes.includes("unresponsive")) return "unresponsive";
  if (!votes.every((v) => v === true)) return "transient";
  const ids = new Set(tabs.map((tab) => tab.id));
  if ((await windows()).some((tab) => !ids.has(tab.id))) return false;
  approved = true;
  await self.skipWaiting();
  return true;
}
let voting: ReturnType<typeof activate> | undefined;
self.addEventListener("message", (event) => {
  if (
    event.data?.type !== "woo-activate" ||
    !event.ports[0] ||
    !event.source ||
    !("url" in event.source) ||
    !String(event.source.url).startsWith(scope)
  )
    return;
  voting ??= activate(event.data.build).finally(() => {
    voting = undefined;
  });
  event.waitUntil(voting.then((ok) => event.ports[0].postMessage(ok)));
});
