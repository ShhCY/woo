import { watch } from "vue";
import {
  useDocumentVisibility,
  useEventListener,
  useIntervalFn,
} from "@vueuse/core";
import { updateLifecycle } from "./update";
import { feedback } from "./updateFeedback";
import { offlineStatus } from "./install";
export function registerOffline() {
  if (
    !("serviceWorker" in navigator) ||
    !isSecureContext ||
    !import.meta.env.PROD
  )
    return;
  const {
    observe,
    attempt,
    blocker,
    checkUpdate,
    registered,
    activated,
    interact,
    foreground,
  } = updateLifecycle;
  let channel: BroadcastChannel | undefined;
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
        activated();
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
  useEventListener(document, ["input", "pointerdown", "keydown"], interact, {
    capture: true,
    passive: true,
  });
  sw.register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then(async (reg) => {
      registered(reg);
      reg.addEventListener("updatefound", () => observe(reg.installing));
      observe(reg.installing);
      await sw.ready;
      clearTimeout(timeout);
      offlineStatus.value = "";
      void checkUpdate();
      const visible = useDocumentVisibility();
      function resume() {
        if (visible.value === "visible") foreground();
      }
      watch(visible, resume);
      useEventListener(window, ["focus", "pageshow"], resume);
      useEventListener(window, "online", () => void checkUpdate());
      useEventListener(window, "pagehide", () =>
        channel?.postMessage("closing"),
      );
      useIntervalFn(
        () => {
          if (visible.value === "visible") void checkUpdate();
        },
        30 * 60 * 1000,
      );
    })
    .catch(() => {
      clearTimeout(timeout);
      feedback(
        "离线服务注册失败，请检查 sw.js 的路径、JavaScript 类型及浏览器权限。",
        false,
      );
    });
}
