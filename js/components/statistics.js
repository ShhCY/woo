
import { itemCount, statusCount, totalQuantity } from "../services/statistics.js";
import { state } from "../state.js";

export function renderStats(systemId = null) {
  const cards = [
    ["all", "物品记录", itemCount(systemId), ""],
    ["quantity", "物品总量", totalQuantity(systemId), ""],
    ["0","使用物品",statusCount(0,systemId),""],
    ["4","闲置物品",statusCount(4,systemId),"yellow"],
  ];
  const active = systemId ? state.statuses[0] : state.overviewList;
  return `<div class="stats">${cards
    .map(
      ([key, label, value, color]) => `
    <button type="button" class="stat-card ${color}" data-stat="${key}" aria-pressed="${key === active}">
      <span class="stat-label">${label}</span>
      <span class="stat-value">${value}</span>
    </button>`,
    )
    .join("")}</div>`;
}

export function bindStats(onSelect) {
  document.querySelectorAll("[data-stat]").forEach((button) => {
    button.onclick = () => onSelect(button.dataset.stat);
  });
}
