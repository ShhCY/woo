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
  ("standalone" in navigator && navigator.standalone === true);
const iosDevice =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const installed = ref(standalone());
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installed.value = false;
  installEvent = e as InstallEvent;
});
window.addEventListener("appinstalled", () => {
  installed.value = true;
  installEvent = null;
  showToast("已安装东西");
});
function showInstallHelp() {
  const instructions =
    installed.value || standalone()
      ? "已安装，可从桌面或主屏幕打开。"
      : location.protocol === "file:"
        ? "本地文件无法安装，请通过 HTTPS 或 localhost 打开。"
        : !isSecureContext
          ? "当前地址不支持安装，请使用 HTTPS 或本机 localhost。"
          : !("serviceWorker" in navigator)
            ? "离线服务不可用，请用 Chrome、Edge 或 Safari 打开。"
            : iosDevice
              ? "在 Safari 中轻点“分享”，选择“添加到主屏幕”，然后轻点“添加”。"
              : "打开浏览器菜单，选择“安装东西”或“添加到主屏幕”。若无此选项，请检查是否已安装。";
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
