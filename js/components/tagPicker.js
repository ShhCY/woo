import { db } from "../core/database.js";
import { escapeHTML } from "../utils/format.js";

export function tagHTML(tag) {
  return `<span class="tag" title="${escapeHTML(tag.name)}"><i class="tag-dot" style="background:${escapeHTML(tag.color || "#999")}"></i><span class="tag-text">${escapeHTML(tag.name)}</span></span>`;
}
export function tagChoices(name, selected = [], allowed = null) {
  return (
    db.tagDefinitions
      .filter((tag) => !allowed || allowed.has(tag.id))
      .map(
        (tag) => `
    <label class="checkbox-chip">
      <input type="checkbox" name="${name}" value="${escapeHTML(tag.id)}" ${selected.includes(tag.id) ? "checked" : ""}>
      ${tagHTML(tag)}
    </label>`,
      )
      .join("") || '<span class="muted">暂无标签</span>'
  );
}
