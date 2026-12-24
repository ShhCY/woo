import { ref } from "vue";
import { hasOverlay } from "../components/overlays";
import { question, showToast } from "../components/feedback";
import { menu } from "../components/menu";
import { panels } from "../components/modal";
import { state } from "../state";
import { rememberPage } from "../router";
import { mainScroll } from "../../composables/mainScroll";
import { busyUpdatingData } from "./guards";
import { offlineStatus } from "./install";

const current = document.querySelector<HTMLMetaElement>(
  'meta[name="woo-build"]',
)?.content;
const interval = 30 * 60 * 1000;
export const checking = ref(false);
let registration: ServiceWorkerRegistration | undefined;
let channel: BroadcastChannel | undefined;
let target = "";
let deferred = false;
let retry: number | undefined;
let notified = false;
let lastCheck = 0;
let activating = false;
let reloading = false;
let interaction = 0;

function idle() {
  return !(
    panels.value.length ||
    question.value ||
    menu.value ||
    hasOverlay() ||
    state.selection ||
    busyUpdatingData() ||
    Date.now() - interaction < 900
  );
}
function feedback(message: string, manual: boolean) {
  offlineStatus.value = message;
  if (manual) showToast(message);
}
function postpone() {
  if (!notified) {
    notified = true;
    showToast("新版本已就绪，完成当前操作后将自动更新。");
  }
  window.clearTimeout(retry);
  retry = window.setTimeout(attempt, 4000);
}
function reload() {
  if (reloading) return;
  if (!idle()) {
    postpone();
    return;
  }
  reloading = true;
  rememberPage();
  try {
    sessionStorage.setItem(
      "woo_update_scroll",
      JSON.stringify({
        url: location.href,
        top: mainScroll.value?.scrollTop ?? 0,
      }),
    );
  } catch {
    /* saved preferences remain available */
  }
  location.reload();
}
// The waiting worker counts every window in scope. BroadcastChannel only wakes peers.
function attempt() {
  if (deferred) return reload();
  const next = registration?.waiting;
  if (!next || !target || activating) return;
  if (!idle()) return postpone();
  activating = true;
  const pair = new MessageChannel();
  const finish = (ok: boolean) => {
    clearTimeout(timer);
    pair.port1.close();
    activating = false;
    if (!ok && registration?.waiting === next) postpone();
  };
  const timer = setTimeout(() => finish(false), 5000);
  pair.port1.onmessage = (e) => finish(e.data === true);
  try {
    next.postMessage({ type: "woo-activate", build: target }, [pair.port2]);
  } catch {
    finish(false);
  }
}
function observe(worker: ServiceWorker | null) {
  if (!worker) return;
  worker.addEventListener("statechange", () => {
    if (worker.state === "installed") {
      setTimeout(() => {
        if (registration?.waiting) {
          if (target) attempt();
          else void checkUpdate();
        }
      }, 100);
    }
    if (
      worker.state === "redundant" &&
      registration?.installing !== worker &&
      !registration?.waiting &&
      target
    ) {
      feedback("更新失败，继续使用当前版本。", true);
      target = "";
    }
  });
}
export async function checkUpdate(manual = false) {
  if (checking.value) return;
  if (!navigator.onLine) {
    if (manual) showToast("当前离线，无法检查更新。");
    return;
  }
  if (!registration || !current) {
    if (manual) showToast("更新服务尚未就绪，请稍后重试。");
    return;
  }
  checking.value = true;
  lastCheck = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("./version.json", {
      cache: "no-store",
      signal: controller.signal,
      redirect: "error",
    });
    if (!response.ok) throw Error();
    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== "object" ||
      !("build" in data) ||
      typeof data.build !== "string" ||
      !/^[0-9a-f]{40}$/.test(data.build) ||
      !("version" in data) ||
      typeof data.version !== "string"
    )
      throw Error();
    if (data.build === current) {
      target = "";
      offlineStatus.value = "";
      if (manual) showToast("当前已是最新版本。");
      return;
    }
    target = data.build;
    feedback("发现新版本 v" + data.version + "，正在准备更新…", manual);
    if (!registration.installing) await registration.update();
    if (registration.waiting) attempt();
    else if (!registration.installing && !deferred)
      feedback("新版本资源尚未就绪，继续使用当前版本。", manual);
  } catch {
    lastCheck = 0;
    feedback("检查更新失败，继续使用当前版本。", manual);
  } finally {
    clearTimeout(timer);
    checking.value = false;
  }
}
export function registerOffline() {
  if (
    !("serviceWorker" in navigator) ||
    !isSecureContext ||
    !import.meta.env.PROD
  )
    return;
  offlineStatus.value = "正在准备离线资源…";
  const sw = navigator.serviceWorker;
  const previous = sw.controller;
  const timeout = setTimeout(
    () => feedback("离线资源尚未就绪，请检查网络。", false),
    15000,
  );
  function changed() {
    const active = sw.controller;
    if (!active || active === previous) return;
    const ready = () => {
      if (active.state === "activated") {
        deferred = true;
        reload();
      }
    };
    active.addEventListener("statechange", ready);
    ready();
  }
  sw.addEventListener("controllerchange", changed);
  sw.addEventListener("message", (e) => {
    if (e.data?.type === "woo-idle") e.ports[0]?.postMessage(idle());
  });
  try {
    channel = new BroadcastChannel("woo-updates:" + import.meta.env.BASE_URL);
    channel.onmessage = () => attempt();
  } catch {
    /* Worker voting also works without BroadcastChannel. */
  }
  for (const event of ["input", "pointerdown", "keydown"])
    document.addEventListener(
      event,
      () => {
        interaction = Date.now();
      },
      { capture: true, passive: true },
    );
  sw.register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then(async (reg) => {
      registration = reg;
      reg.addEventListener("updatefound", () => observe(reg.installing));
      observe(reg.installing);
      await sw.ready;
      clearTimeout(timeout);
      offlineStatus.value = "";
      void checkUpdate();
      function foreground() {
        if (document.hidden) return;
        attempt();
        if (Date.now() - lastCheck > 3000) void checkUpdate();
      }
      document.addEventListener("visibilitychange", foreground);
      window.addEventListener("focus", foreground);
      window.addEventListener("pageshow", foreground);
      window.addEventListener("online", () => void checkUpdate());
      window.addEventListener("pagehide", () =>
        channel?.postMessage("closing"),
      );
      window.setInterval(() => {
        if (!document.hidden) void checkUpdate();
      }, interval);
    })
    .catch(() => {
      clearTimeout(timeout);
      feedback(
        "离线服务注册失败，请检查 sw.js 的路径、JavaScript 类型及浏览器权限。",
        false,
      );
    });
}
