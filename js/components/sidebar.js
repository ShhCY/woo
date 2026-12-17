import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { navigate } from "../router.js";
import { itemCount } from "../services/statistics.js";
import { state } from "../state.js";
import { escapeHTML } from "../utils/format.js";

export function renderSidebar() {
  const nav = document.getElementById("systemNav");
  nav.innerHTML = db.systems
    .slice()
    .sort(compareOrder)
    .map(
      (system) => `
      <button class="nav-item ${state.page === "system" && state.systemId === system.id ? "active" : ""}"
        data-system="${escapeHTML(system.id)}">
        <span>${escapeHTML(system.name)}</span>
        <span class="nav-count">${itemCount(system.id)}</span>
      </button>
    `,
    )
    .join("");

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === state.page);
    button.onclick = () => {
      navigate(button.dataset.page);
      closeMobileSidebar();
    };
  });
  nav.querySelectorAll("[data-system]").forEach((button) => {
    button.onclick = () => {
      navigate("system", button.dataset.system);
      closeMobileSidebar();
    };
  });
}
export function closeMobileSidebar() {
  document.getElementById("mobileMenuBtn")?.setAttribute("aria-expanded", "false");
  document.getElementById("sidebar")?.classList.remove("mobile-open");
  document.getElementById("mobileSidebarBackdrop")?.classList.remove("active");
}
export function bindMobileNavigation() {
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  if (mobileMenuBtn)
    mobileMenuBtn.onclick = () => {
      mobileMenuBtn.setAttribute("aria-expanded", "true");
      document.getElementById("sidebar")?.classList.add("mobile-open");
      document.getElementById("mobileSidebarBackdrop")?.classList.add("active");
      document.querySelector("#sidebar .nav-item.active, #sidebar .nav-item")?.focus({ preventScroll: true });
    };
  const mobileBackdrop = document.getElementById("mobileSidebarBackdrop");
  if (mobileBackdrop) mobileBackdrop.onclick = closeMobileSidebar;
}
