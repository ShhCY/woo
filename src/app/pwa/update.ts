import { ref } from "vue";
import { hasOverlay } from "../components/overlays";

import { APP_VERSION } from "../config";
import { question, showToast, type ToastKind } from "../components/feedback";
import { menu } from "../components/menu";
import { panels } from "../components/modal";
import { state } from "../state";
import { rememberPage } from "../router";
import { mainScroll } from "../../composables/mainScroll";
import { protectedReason } from "./guards";
import { offlineStatus } from "./install";

const current = document.querySelector<HTMLMetaElement>(
  'meta[name="woo-build"]',
)?.content;
const interval = 30 * 60 * 1000;
export const checking = ref(false);
let registration: ServiceWorkerRegistration | undefined;
let channel: BroadcastChannel | undefined;
let target:
  | { build: string; version: string; manual: boolean; notified: boolean }
  | undefined;
let deferred = false;
let retry: number | undefined;

let lastCheck = 0;
let activating = false;
let reloading = false;
let interaction = 0;

const waitMessages = {
  draft: "保存或取消编辑后将自动更新",
  selection: "结束批量选择后将自动更新",
  operation: "数据操作完成后将自动更新",
  busy: "等待其他窗口完成操作",
  unresponsive: "其他窗口暂未响应，稍后自动重试",
};
function blocker() {
  const reason = protectedReason();
  if (reason) return reason;
  if (state.selection) return "selection";
  if (
    panels.value.length ||
    question.value ||
    menu.value ||
    hasOverlay() ||
    Date.now() - interaction < 900
  )
    return "transient";
}
function feedback(message: string, manual: boolean, kind: ToastKind = "info") {
  offlineStatus.value = message;
  if (manual) showToast(message, kind, "woo-update");
}
function postpone(
  reason: keyof typeof waitMessages | "transient" = "transient",
) {
  if (
    reason !== "transient" &&
    target?.manual &&
    !target.notified &&
    target.version !== APP_VERSION
  ) {
    target.notified = true;
    feedback(waitMessages[reason], true);
  }
  window.clearTimeout(retry);
  retry = window.setTimeout(attempt, reason === "transient" ? 1000 : 4000);
}
function fail() {
  const report = !!target?.manual;
  window.clearTimeout(retry);
  target = undefined;
  feedback("更新失败，已保留当前版本", report, "error");
}
function reload() {
  if (reloading) return;
  const reason = blocker();
  if (reason) return postpone(reason);
  reloading = true;
  rememberPage();
  try {
    sessionStorage.setItem(
      "woo_update_scroll",
      JSON.stringify({
        url: location.href,
        version: APP_VERSION,
        build: current,
        target: target?.build,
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
  const reason = blocker();
  if (reason) return postpone(reason);
  activating = true;
  const pair = new MessageChannel();
  const finish = (reply: unknown) => {
    clearTimeout(timer);
    pair.port1.close();
    activating = false;
    if (reply !== true && registration?.waiting === next) {
      if (reply === "mismatch" && !registration.installing) fail();
      else if (reply === "busy" || reply === "unresponsive") postpone(reply);
      else postpone();
    }
  };
  const timer = setTimeout(() => finish("unresponsive"), 5000);
  pair.port1.onmessage = (e) => finish(e.data);
  try {
    next.postMessage({ type: "woo-activate", build: target.build }, [
      pair.port2,
    ]);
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
      fail();
    }
  });
}
export async function checkUpdate(manual = false) {
  if (checking.value) return;
  if (!navigator.onLine) {
    if (manual) feedback("当前离线，无法检查更新", true, "warning");
    return;
  }
  if (!registration || !current) {
    if (manual) feedback("更新服务尚未就绪，请稍后重试", true, "warning");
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
      typeof data.version !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(data.version)
    )
      throw Error();
    if (data.build === current) {
      target = undefined;
      offlineStatus.value = "";
      if (manual) showToast("已是最新版本", "success", "woo-update");
      return;
    }
    if (target?.build !== data.build)
      target = {
        build: data.build,
        version: data.version,
        manual,
        notified: false,
      };
    else if (manual) {
      target.manual = true;
      target.notified = false;
    }
    if (manual && data.version !== APP_VERSION)
      feedback("正在更新至 v" + data.version + "…", true);
    else if (manual) showToast("已是最新版本", "success", "woo-update");

    if (!registration.installing) await registration.update();
    if (!target) return;
    if (registration.waiting) attempt();
    else if (!registration.installing && !deferred) fail();
  } catch {
    lastCheck = 0;
    if (target && !registration.waiting && !registration.installing) fail();
    else feedback("检查更新失败，已保留当前版本", manual, "error");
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
    if (e.data?.type === "woo-idle") {
      const reason = blocker();
      e.ports[0]?.postMessage(reason === "transient" ? "transient" : !reason);
    }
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
