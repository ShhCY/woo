import { db } from "../core/database.js";
import { escapeHTML } from "../utils/format.js";

export function tagHTML(tag) {
  return `<span class="tag"><i class="tag-dot" style="background:${escapeHTML(tag.color || "#999")}"></i>${escapeHTML(tag.name)}</span>`;
}
export function tagChoices(name, selected = []) {
  return (
    db.tagDefinitions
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
