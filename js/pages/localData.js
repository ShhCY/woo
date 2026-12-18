import { bindBackups } from "./backupManager.js";
import { migrate } from "../core/lifecycle.js";
import { ask, reportError } from "../components/feedback.js";
import { renderPageHeader } from "../components/pageHeader.js";
import { showToast } from "../components/toast.js";
import { STORAGE_KEY, DATA_VERSION } from "../config.js";
import { db, loadWarning, replaceDB } from "../core/database.js";
import { DEFAULT_DB, deepClone } from "../core/model.js";
import { validateImportedDB } from "../core/validation.js";
import { offlineStatus } from "../pwa/install.js";
import { resetNavigation } from "../router.js";
import { on } from "../utils/dom.js";
import { render } from "../view.js";

export function renderSettingsPage() {
  return `
    ${renderPageHeader("本地数据")}
    <section class="panel">
      <div class="panel-header"><div class="panel-title">当前数据概况</div></div>
      <div class="panel-body detail-grid">
        <div><div class="detail-field-label">系统数量</div><div class="detail-field-value">${db.systems.length}</div></div>
        <div><div class="detail-field-label">分类数量</div><div class="detail-field-value">${db.categories.length}</div></div>
        <div><div class="detail-field-label">物品记录</div><div class="detail-field-value">${db.items.length}</div></div>
        <div><div class="detail-field-label">标签数量</div><div class="detail-field-value">${db.tagDefinitions.length}</div></div>
        <div><div class="detail-field-label">属性定义</div><div class="detail-field-value">${db.attributeDefinitions.length}</div></div>
        <div><div class="detail-field-label">数据版本</div><div class="detail-field-value">V${DATA_VERSION}</div></div>
        <div style="grid-column:1/-1" class="sync-note" id="storageOffline" ${offlineStatus ? "" : "hidden"}>${offlineStatus}</div>
      </div>
    </section>
    <section class="panel">
      <div class="panel-header"><div class="panel-title">本地数据备份</div></div>
      <div class="panel-body"><p class="muted">本地数据保存在当前浏览器 LocalStorage 中。建议在重要修改前导出 JSON 备份。</p><div class="actions"><button class="btn primary" id="settingsExportBtn">导出 JSON</button><button class="btn" id="settingsImportBtn">导入 JSON</button></div></div>
    </section>
    <section class="panel"><div class="panel-header"><div class="panel-title">备份与恢复</div></div><div class="panel-body"><div class="actions"><button class="btn" id="manualBackup">手动备份</button><button class="btn" id="auditDB">检查完整性</button></div><div id="backups"></div></div></section><section class="panel"><div class="panel-header"><div class="panel-title">危险操作</div></div><div class="panel-body"><p class="muted">清空当前浏览器中的物品管理数据。此操作不可撤销，请先导出备份。</p><button class="btn danger" id="resetDataBtn">清空并重新初始化</button></div></section>
  `;
}
function exportJSON() {
  const blob = new Blob([loadWarning ? localStorage.getItem(STORAGE_KEY) : JSON.stringify(db, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wuji-inventory-data-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("数据导出已开始");
}

export function importJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const imported = migrate(JSON.parse(reader.result));
      validateImportedDB(imported);
      if (!(await ask("导入将覆盖当前浏览器中的全部数据，建议先导出备份。确定继续吗？", "导入并覆盖", true)))
        return;
      replaceDB(imported, "导入覆盖前");
      resetNavigation();
      render();
      showToast("数据导入成功");
    } catch (error) {
      reportError("导入失败：" + error.message);
    } finally {
      event.target.value = "";
    }
  };
  reader.onerror = () => {
    event.target.value = "";
    reportError("文件读取失败，请检查文件后重试。");
  };
  reader.readAsText(file, "utf-8");
}

async function resetData() {
  if (!(await ask("确定清空当前数据并重新初始化吗？此操作不可撤销。", "清空数据", true))) return;
  if (!(await ask("再次确认：当前所有系统、分类、物品、标签和属性都会被清空。", "清空数据", true))) return;
  replaceDB(deepClone(DEFAULT_DB), "重置库存前");
  resetNavigation();
  render();
  showToast("数据已重新初始化");
}
export function bindSettingsPage() {
  bindBackups();
  on("settingsExportBtn", "click", exportJSON);
  on("settingsImportBtn", "click", () => document.getElementById("importFile").click());
  on("resetDataBtn", "click", resetData);
}
