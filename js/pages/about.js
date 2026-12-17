import { openModal } from "../components/modal.js";
import { closeMobileSidebar } from "../components/sidebar.js";
import { APP_AUTHOR, APP_NAME, APP_VERSION } from "../config.js";
import { installWuji } from "../pwa/install.js";

export function openAbout() {
  closeMobileSidebar();
  openModal(
    "关于物迹",
    `
    <div class="about-brand">
      <img src="${document.querySelector(".brand-logo").src}" width="54" height="54" alt="">
      <div><strong>${APP_NAME} <small class="muted app-version">v${APP_VERSION}</small></strong><span class="muted">作者 · ${APP_AUTHOR}</span></div>
    </div>
    <p>按系统和分类整理个人物品，用标签和自定义属性记录细节，随时查看哪些物品需要添置、更换或丢弃，哪些仍在闲置。</p>
    <p>支持离线使用、JSON 备份和 Supabase 多设备同步。</p>`,
    '<button class="btn primary" id="installApp" type="button">安装物迹</button>',
  );
  const card = document.querySelector("#modalRoot .modal");
  card.classList.add("about-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", "关于物迹");
  document.getElementById("installApp").onclick = installWuji;
  const close = document.getElementById("modalCloseBtn");
  close.setAttribute("aria-label", "关闭");
  close.focus();
}
