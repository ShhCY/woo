import { closeModal, openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";

let installEvent;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const iosDevice =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let installed = standalone();
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installed = false;
  installEvent = e;
});
window.addEventListener("appinstalled", () => {
  installed = true;
  installEvent = null;
  showToast("已安装物迹");
});
function showInstallHelp() {
  const instructions =
    installed || standalone()
      ? "物迹已安装。可从桌面或主屏幕打开应用。"
      : location.protocol === "file:"
        ? "直接打开 HTML 无法安装。请完整解压 ZIP，在文件夹中启动本地服务，通过 http://localhost:8765/ 打开。手机请使用 HTTPS 网站。"
        : !isSecureContext
          ? "当前地址不支持安装，请使用 HTTPS 或本机 localhost。"
          : !("serviceWorker" in navigator)
            ? "当前浏览器未启用离线服务，请用 Chrome、Edge 或 Safari 打开。"
            : iosDevice
              ? "在 Safari 中轻点“分享”，选择“添加到主屏幕”，然后轻点“添加”。"
              : "打开浏览器菜单，选择“安装物迹”或“添加到主屏幕”。如果没有此选项，请检查应用是否已安装。";
  openModal(
    "安装物迹",
    `<p style="line-height:1.8">${instructions}</p><div id="offlineStatus" ${offlineStatus ? "" : "hidden"} class="sync-note">${offlineStatus}</div>`,
    '<button class="btn primary" id="installDone">知道了</button>',
  );
  document.getElementById("installDone").onclick = closeModal;
}
export async function installWuji() {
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
export let offlineStatus = "离线功能需要 HTTPS 或 localhost。";
function reportOffline(message) {
  offlineStatus = message;
  const status = document.getElementById("storageOffline");
  if (status) {
    status.hidden = !message;
    status.textContent = message;
  }
  const el = document.getElementById("offlineStatus");
  if (el) {
    el.hidden = !message;
    el.textContent = message;
  }
}
export function registerOffline() {
  if ("serviceWorker" in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    reportOffline("正在准备离线资源…");
    const timer = setTimeout(
      () => reportOffline("离线资源尚未就绪，请检查 sw.js 是否可访问，并确认所有文件已部署到同一目录。"),
      15000,
    );
    navigator.serviceWorker
      .register("./sw.js", { type: "module", scope: "./", updateViaCache: "none" })
      .then(async (registration) => {
        if (registration.active && !registration.installing && !registration.waiting) {
          registration.update().catch(() => {});
        }
        await navigator.serviceWorker.ready;
        clearTimeout(timer);
        reportOffline("");
      })
      .catch(() => {
        clearTimeout(timer);
        reportOffline("离线服务注册失败，请检查 sw.js 的路径、JavaScript 类型及浏览器权限。");
      });
  }
}
