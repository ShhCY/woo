import { ref } from "vue";
import { openModal } from "../components/modal.ts";
import { showToast } from "../components/feedback.ts";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<unknown>;
}
let installEvent: InstallEvent | null = null;
const standalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  ("standalone" in navigator && navigator.standalone);
const iosDevice =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let installed = standalone();
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installed = false;
  installEvent = e as InstallEvent;
});
window.addEventListener("appinstalled", () => {
  installed = true;
  installEvent = null;
  showToast("已安装东西");
});
function showInstallHelp() {
  const instructions =
    installed || standalone()
      ? "东西已安装。可从桌面或主屏幕打开应用。"
      : location.protocol === "file:"
        ? "直接打开 HTML 无法安装。请完整解压 ZIP，在文件夹中启动本地服务，通过 http://localhost:8765/ 打开。手机请使用 HTTPS 网站。"
        : !isSecureContext
          ? "当前地址不支持安装，请使用 HTTPS 或本机 localhost。"
          : !("serviceWorker" in navigator)
            ? "当前浏览器未启用离线服务，请用 Chrome、Edge 或 Safari 打开。"
            : iosDevice
              ? "在 Safari 中轻点“分享”，选择“添加到主屏幕”，然后轻点“添加”。"
              : "打开浏览器菜单，选择“安装东西”或“添加到主屏幕”。如果没有此选项，请检查应用是否已安装。";
  openModal({ kind: "install", instructions });
}
export async function installWoo() {
  if (!installEvent) return showInstallHelp();
  const event = installEvent;
  installEvent = null;
  try {
    await event.prompt();
    await event.userChoice;
  } catch {
    showInstallHelp();
  }
}
export const offlineStatus = ref("离线功能需要 HTTPS 或 localhost。");
function reportOffline(message: string) {
  offlineStatus.value = message;
}
export function registerOffline() {
  if (
    "serviceWorker" in navigator &&
    isSecureContext &&
    /^https?:$/.test(location.protocol)
  ) {
    reportOffline("正在准备离线资源…");
    const timer = setTimeout(
      () =>
        reportOffline(
          "离线资源尚未就绪，请检查 sw.js 是否可访问，并确认所有文件已部署到同一目录。",
        ),
      15000,
    );
    navigator.serviceWorker
      .register("./sw.js", { scope: "./", updateViaCache: "none" })
      .then(async (registration) => {
        const updating = !!registration.active;
        await navigator.serviceWorker.ready;
        clearTimeout(timer);
        reportOffline("");
        function checkWaiting() {
          if (registration.waiting)
            reportOffline("新版本已就绪，关闭所有东西窗口后重新打开即可更新。");
        }
        function observe() {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed") checkWaiting();
            if (worker.state === "redundant" && registration.active)
              reportOffline("离线资源更新失败，仍可使用当前版本。");
          });
        }
        registration.addEventListener("updatefound", observe);
        observe();
        checkWaiting();
        let lastCheck = 0;
        async function refresh() {
          if (
            document.hidden ||
            !navigator.onLine ||
            registration.installing ||
            registration.waiting ||
            Date.now() - lastCheck < 60000
          )
            return;
          lastCheck = Date.now();
          try {
            await registration.update();
            if (!registration.installing && !registration.waiting)
              reportOffline("");
            checkWaiting();
          } catch {
            lastCheck = 0;
            reportOffline("检查更新失败，仍可使用当前版本。");
          }
        }
        document.addEventListener("visibilitychange", refresh);
        window.addEventListener("online", refresh);
        if (updating) void refresh();
      })
      .catch(() => {
        clearTimeout(timer);
        reportOffline(
          "离线服务注册失败，请检查 sw.js 的路径、JavaScript 类型及浏览器权限。",
        );
      });
  }
}
