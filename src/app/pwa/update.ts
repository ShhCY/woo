import { offlineStatus } from "./install";
import { ref } from "vue";
import { hasOverlay } from "../../composables/useBackDismiss";

import { APP_VERSION } from "../config";
import { question, showToast } from "../components/feedback";
import { menu } from "../components/menu";
import { panels } from "../components/modal";
import { state } from "../state";
import { rememberPage } from "../router";
import {
  current,
  feedback,
  waitMessages,
  saveUpdatePosition,
} from "./updateFeedback";
import { protectedReason } from "./guards";

export const checking = ref(false);
let registration: ServiceWorkerRegistration | undefined;

let target:
  | { build: string; version: string; manual: boolean; notified: boolean }
  | undefined;
let deferred = false;
let retry: number | undefined;

let lastCheck = 0;
let activating = false;
let reloading = false;
let interaction = 0;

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
  saveUpdatePosition(target?.build);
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
    else if (manual) feedback("正在更新…", true);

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
export const updateLifecycle = {
  observe,
  attempt,
  blocker,
  checkUpdate,
  registered(reg: ServiceWorkerRegistration) {
    registration = reg;
  },
  activated() {
    deferred = true;
    reload();
  },
  interact() {
    interaction = Date.now();
  },
  foreground() {
    attempt();
    if (Date.now() - lastCheck > 3000) void checkUpdate();
  },
};
