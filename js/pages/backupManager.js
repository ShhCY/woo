import { STORAGE_KEY } from "../config.js";
import { db, replaceDB, loadWarning } from "../core/database.js";
import { backups, snapshot, forgetBackup } from "../core/backups.js";
import { difference, migrate } from "../core/lifecycle.js";
import { validateImportedDB } from "../core/validation.js";
import { ask, reportError } from "../components/feedback.js";
import { showToast } from "../components/toast.js";
import { escapeHTML as e } from "../utils/format.js";
import { render } from "../view.js";

export function bindBackups() {
  const root = document.getElementById("backups");
  let entries = [];
  async function draw() {
    entries = await backups();
    root.innerHTML =
      entries
        .map((b) => {
          let count = "原始文件";
          try {
            count = JSON.parse(b.raw).items.length + " 条记录";
          } catch {}
          return `<div class="management-row"><div>${e(b.reason)} · ${e(new Date(b.time).toLocaleString())}<br>${count} · ${Math.ceil(new Blob([b.raw]).size / 1024)} KB</div>
      <div class="row-actions">${["导出", "恢复", "删除"].map((op) => `<button class="btn small" data-id="${e(b.id)}">${op}</button>`).join("")}</div></div>`;
        })
        .join("") || "暂无备份";
  }
  draw().catch((err) => (root.textContent = "备份库暂不可用：" + err.message));
  document.getElementById("manualBackup").onclick = async () => {
    try {
      snapshot(loadWarning ? localStorage.getItem(STORAGE_KEY) : db, "手动备份", "manual");
      await draw();
    } catch (err) {
      reportError(err.message);
    }
  };
  root.onclick = async (event) => {
    const b = entries.find((b) => b.id === event.target.dataset.id);
    if (!b) return;
    try {
      if (event.target.textContent === "导出") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([b.raw], { type: "application/json" }));
        a.download = "东西备份-" + b.id + ".json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } else if (event.target.textContent === "删除") {
        if (await ask("永久删除此备份？", "删除", true)) {
          await forgetBackup(b.id);
          await draw();
        }
      } else {
        const next = migrate(JSON.parse(b.raw));
        validateImportedDB(next);
        if (await ask("恢复此备份并覆盖本机库存？\n" + difference(db, next), "恢复", true)) {
          replaceDB(next, "恢复备份前");
          render();
          showToast("备份已恢复");
        }
      }
    } catch (err) {
      reportError(err.message);
    }
  };
  document.getElementById("auditDB").onclick = async () => {
    try {
      const next = loadWarning ? migrate(JSON.parse(localStorage.getItem(STORAGE_KEY))) : structuredClone(db),
        seen = new Set();
      const before = next.itemTags.length;
      next.itemTags = next.itemTags.filter((x) => {
        const key = JSON.stringify([x.itemId, x.tagId]);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      validateImportedDB(next);
      const count = before - next.itemTags.length;
      if (!count) return showToast("完整性检查通过");
      if (await ask("发现 " + count + " 个重复标签关联。备份后合并？", "修复")) {
        replaceDB(next, "完整性修复前");
        render();
      }
    } catch (err) {
      reportError("请核对原始数据或选择有效备份：" + err.message);
    }
  };
}
