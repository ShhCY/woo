let activePopup = null;
export function dismissPopup(restoreFocus = false) {
  if (!activePopup) return;
  const { anchor, menu } = activePopup;
  activePopup = null;
  menu.remove();
  anchor.setAttribute("aria-expanded", "false");
  if (restoreFocus) anchor.focus({ preventScroll: true });
}
export function popup(anchor, groups, choose, tree = null) {
  const same = activePopup?.anchor === anchor;
  dismissPopup();
  if (same) return;
  const menu = document.createElement("div");
  menu.className = "system-actions-popover choice-popup";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", anchor.getAttribute("aria-label") || anchor.textContent);
  if (tree) {
    menu.classList.add("tree-popup");
    menu.setAttribute("role", "dialog");
    menu.append(tree);
  }
  for (const { title, entries, current, renderLabel } of groups) {
    const section = document.createElement("div");
    section.setAttribute("role", "group");
    if (title) {
      section.setAttribute("aria-label", title);
      section.innerHTML = `<div class="tag-filter-heading">${title}</div>`;
    }
    for (const [value, label] of entries) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "system-menu-action" + (value === "delete" ? " danger" : "");
      button.dataset.choice = value;
      if (renderLabel) button.innerHTML = renderLabel(value);
      else button.textContent = label;
      button.setAttribute("role", current == null ? "menuitem" : "menuitemradio");
      if (current != null) button.setAttribute("aria-checked", value === String(current));
      button.onclick = () => {
        dismissPopup(true);
        choose(value);
      };
      section.append(button);
    }
    menu.append(section);
  }
  if (!anchor.closest(".modal, .item-detail-modal")) menu.style.zIndex = "200";
  document.body.append(menu);

  anchor.setAttribute("aria-expanded", "true");
  const rect = anchor.getBoundingClientRect();
  activePopup = { anchor, menu, rect };
  const below = innerHeight - rect.bottom - 14,
    above = rect.top - 14;
  const up = (tree || menu.offsetHeight > below) && above > below;
  menu.style.maxHeight = Math.max(0, up ? above : below) + "px";
  menu.style.left = Math.max(8, Math.min(rect.left, innerWidth - menu.offsetWidth - 8)) + "px";
  if (up) {
    menu.style.top = "auto";
    menu.style.bottom = innerHeight - rect.top + 6 + "px";
  } else menu.style.top = rect.bottom + 6 + "px";
  menu.tabIndex = -1;
  const buttons = [...menu.querySelectorAll("button")];
  menu.onkeydown = (e) => {
    if (e.key === "Tab") return dismissPopup(true);
    const visible = buttons.filter((b) => b.getClientRects().length);
    const index = visible.indexOf(document.activeElement);
    const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: visible.length - 1 }[e.key];
    if (typeof next !== "number" || !visible.length) return;
    e.preventDefault();
    visible[(next + visible.length) % visible.length].focus();
  };
  const focus = menu.querySelector('[aria-checked="true"],[aria-pressed="true"]') || buttons[0];
  (focus || menu).focus({ preventScroll: true });
  if (focus) menu.scrollTop = Math.max(0, focus.offsetTop - menu.clientHeight / 2);
}
document.addEventListener(
  "click",
  (e) => {
    if (activePopup && !activePopup.menu.contains(e.target) && !activePopup.anchor.contains(e.target))
      dismissPopup();
  },
  true,
);
document.addEventListener(
  "keydown",
  (e) => {
    if (activePopup && !e.isComposing && e.key === "Escape") {
      e.stopImmediatePropagation();
      dismissPopup(true);
    }
  },
  true,
);
window.addEventListener("resize", () => dismissPopup());
window.addEventListener(
  "scroll",
  (e) => {
    if (!activePopup || activePopup.menu.contains(e.target)) return;
    const { anchor, rect } = activePopup;
    const current = anchor.getBoundingClientRect();
    if (Math.abs(current.top - rect.top) > 1 || Math.abs(current.left - rect.left) > 1) dismissPopup();
  },
  true,
);

// 先关闭外部菜单，再让点击事件继续触发目标控件。
document.addEventListener(
  "click",
  (event) => {
    document.querySelectorAll(".system-actions-menu[open], .tag-filter-menu[open]").forEach((menu) => {
      if (!menu.contains(event.target) || event.target.closest(".system-menu-action")) {
        menu.open = false;
      }
    });
  },
  true,
);

// details 保留浏览器的展开语义，按触发点位置限制浮层，内部只保留一层滚动。
document.addEventListener(
  "toggle",
  (event) => {
    const details = event.target;
    if (!details.matches(".tag-filter-menu, .system-actions-menu") || !details.open) return;
    const anchor = details.querySelector("summary");
    const panel = anchor.nextElementSibling;
    const rect = anchor.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const up = below < panel.scrollHeight && above > below;
    const left = Math.max(
      8,
      Math.min(rect.left, document.documentElement.clientWidth - panel.offsetWidth - 8),
    );
    Object.assign(panel.style, {
      left: left - details.getBoundingClientRect().left + "px",
      right: "auto",
      transform: "none",
      top: up ? "auto" : "calc(100% + 6px)",
      bottom: up ? "calc(100% + 6px)" : "auto",
      maxHeight: Math.max(0, Math.min(330, up ? above : below)) + "px",
      overflowY: "auto",
    });
    const selected = panel.querySelector("input:checked");
    if (selected)
      panel.scrollTop =
        selected.getBoundingClientRect().top -
        panel.getBoundingClientRect().top +
        panel.scrollTop -
        panel.clientHeight / 2;
  },
  true,
);
window.addEventListener("resize", () => {
  document
    .querySelectorAll(".tag-filter-menu[open],.system-actions-menu[open]")
    .forEach((menu) => (menu.open = false));
});
