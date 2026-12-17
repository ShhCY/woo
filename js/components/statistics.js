import { STATUS } from "../config.js";
import { itemCount, statusCount, totalQuantity } from "../services/statistics.js";
import { state } from "../state.js";

export function renderStats(systemId = null) {
  const cards = [
    ["all", "物品记录数", itemCount(systemId), ""],
    ["quantity", "物品总数量", totalQuantity(systemId), ""],
    ...["green", "red", "cyan", "yellow"].map((color, i) => [
      String(i + 1),
      STATUS[i + 1].name,
      statusCount(i + 1, systemId),
      color,
    ]),
  ];
  const active = systemId ? state.status : state.overviewList;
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
