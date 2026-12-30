import { APP_VERSION } from "../config";
import { showToast, type ToastKind } from "../components/feedback";
import { mainScroll } from "../../composables/mainScroll";
import { offlineStatus } from "./install";
const key = "woo_update_scroll";
export const current = document.querySelector<HTMLMetaElement>(
  'meta[name="woo-build"]',
)?.content;
export const waitMessages = {
  draft: "保存或取消编辑后将自动更新",
  selection: "结束批量选择后将自动更新",
  operation: "数据操作完成后将自动更新",
  busy: "等待其他窗口完成操作",
  unresponsive: "其他窗口暂未响应，稍后自动重试",
};
export function feedback(
  message: string,
  manual: boolean,
  kind: ToastKind = "info",
) {
  offlineStatus.value = message;
  if (manual) showToast(message, kind, "woo-update");
}
export function saveUpdatePosition(target?: string) {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        url: location.href,
        version: APP_VERSION,
        build: current,
        target,
        top: mainScroll.value?.scrollTop ?? 0,
      }),
    );
  } catch {
    /* saved preferences remain available */
  }
}
export function restoreUpdatePosition(scroll: number) {
  let top = scroll;
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    const saved = JSON.parse(raw || "null");
    if (saved?.url === location.href && Number.isFinite(saved.top)) {
      top = saved.top;
      const build = current;
      // Earlier controllers stored only the route and scroll position on activation.
      const legacy =
        saved.version === undefined &&
        saved.build === undefined &&
        !saved.target;
      const switched =
        saved.build &&
        saved.build !== build &&
        saved.version &&
        saved.version !== APP_VERSION &&
        (!saved.target || saved.target === build);
      if (build && (legacy || switched))
        showToast("已更新至 v" + APP_VERSION, "success", "woo-update");
    }
  } catch {
    /* Storage may be disabled. */
  }
  return top;
}
