import { formatDetailDate } from "../utils/date.js";
import { difference, migrate } from "../core/lifecycle.js";
import { snapshot } from "../core/backups.js";
import { ask } from "../components/feedback.js";
import { renderPageHeader } from "../components/pageHeader.js";
import { showToast } from "../components/toast.js";
import { db, replaceDB } from "../core/database.js";
import { deepClone } from "../core/model.js";
import { resetNavigation } from "../router.js";
import {
  getSupabaseConfig,
  getSupabaseSyncMeta,
  setupSQL,
  checkUpload,
  fetchSnapshot,
  writeSnapshot,
  inventoryRequest,
  saveSupabaseConfig,
  saveSupabaseSyncMeta,
  targetOf,
} from "../services/supabase.js";
import { now } from "../utils/date.js";
import { on } from "../utils/dom.js";
import { escapeHTML } from "../utils/format.js";
import { render } from "../view.js";

let supabaseStatusMessage = "尚未连接 Supabase。请先配置项目 URL 和 Publishable/anon key。";
let supabaseStatusType = "";

let connectedTarget = "";
if (getSupabaseConfig().url) supabaseStatusMessage = "已读取本机配置，可检查云端版本。";
function setSupabaseStatus(message, type = "") {
  supabaseStatusMessage = message;
  supabaseStatusType = type;
  const el = document.getElementById("supabaseSyncStatus");
  if (el) {
    el.textContent = message;
    el.className = "sync-status" + (type ? " " + type : "");
  }
}
async function configureSupabase() {
  const url = document.getElementById("supabaseUrl")?.value.trim() || "";
  const key = document.getElementById("supabaseKey")?.value.trim() || "";
  if (!url || !key)
    return setSupabaseStatus("请填写 Supabase Project URL 和 Publishable/anon key。", "error");
  let parsed;
  try {
    parsed = new URL(url);
  } catch (_) {
    return setSupabaseStatus("Supabase URL 格式不正确。", "error");
  }
  if (parsed.protocol !== "https:") return setSupabaseStatus("Supabase URL 必须使用 HTTPS。", "error");
  try {
    const config = {
      url: url.replace(/\/+$/, ""),
      key,
      data_namespace: document.getElementById("supabaseNamespace").value.trim() || "default",
    };
    setSupabaseStatus("正在验证连接…");
    const row = await inventoryRequest(config);
    saveSupabaseConfig(config);
    connectedTarget = targetOf(config);
    setSupabaseStatus(
      row ? "连接成功，云端已有数据。" : "连接成功，云端为空。请核对本机数据后上传。",
      "success",
    );
    render();
  } catch (error) {
    setSupabaseStatus("连接失败：" + error.message, "error");
  }
}
async function readSupabaseSnapshot(config = getSupabaseConfig()) {
  const snapshot = await fetchSnapshot(config);
  connectedTarget = targetOf(config);
  const badge = document.getElementById("syncBadge");
  if (badge) badge.textContent = "已连接";
  return snapshot;
}
async function checkSupabaseRemote() {
  try {
    setSupabaseStatus("正在检查云端数据…");
    const remote = await readSupabaseSnapshot();
    const meta = getSupabaseSyncMeta();
    if (!remote.exists) return setSupabaseStatus("云端尚无东西数据。可以将当前本地数据首次上传。", "warning");
    const changed = meta.updatedAt && meta.updatedAt !== remote.updatedAt;
    setSupabaseStatus(
      `云端数据读取成功。\n更新时间：${formatDetailDate(remote.updatedAt)}\n与上次同步相比：${changed ? "云端数据已变化" : meta.updatedAt ? "云端数据未变化" : "尚无同步基线"}`,
      changed ? "warning" : "success",
    );
  } catch (error) {
    setSupabaseStatus("检查失败：" + error.message, "error");
  }
}
async function downloadSupabaseData() {
  try {
    setSupabaseStatus("正在下载云端数据…");
    const config = getSupabaseConfig();
    const remote = await readSupabaseSnapshot(config);
    if (!remote.exists) throw new Error("云端没有东西数据，请先上传本地数据。");
    if (
      !(await ask(
        "下载「" +
          (getSupabaseConfig().data_namespace || "default") +
          "」（云端版本 " +
          formatDetailDate(remote.updatedAt) +
          "）将覆盖当前浏览器中的全部东西数据。差异如下：\n" +
          difference(db, migrate(remote.data)) +
          (remote.data.items.length === 0 ? "\n警告：云端物品为空。" : "") +
          "\n确定继续吗？",
        "下载并覆盖",
        true,
      ))
    )
      return setSupabaseStatus("已取消下载。", "warning");
    if (targetOf(config) !== targetOf(getSupabaseConfig())) throw Error("同步目标已变化");
    replaceDB(migrate(deepClone(remote.data)), "下载覆盖前");
    saveSupabaseSyncMeta({ updatedAt: remote.updatedAt, syncedAt: now(), direction: "下载" });
    resetNavigation();
    render();
    setSupabaseStatus("云端数据已下载并覆盖本机数据。", "success");
    showToast("云端数据下载成功");
  } catch (error) {
    setSupabaseStatus("下载失败：" + error.message, "error");
  }
}
async function uploadSupabaseData() {
  try {
    const config = getSupabaseConfig();
    setSupabaseStatus("正在检查云端版本…");
    const remote = await readSupabaseSnapshot(config);
    const meta = checkUpload(config, remote);
    const message = remote.exists
      ? difference(migrate(remote.data), db)
      : "首次上传，共 " + db.items.length + " 条物品记录";
    if (
      !(await ask(
        "上传至「" +
          config.data_namespace +
          "」\n" +
          message +
          (remote.exists && !meta.updatedAt ? "\n本机尚无同步基线。" : "") +
          (db.items.length === 0 ? "\n本机物品为空。" : "") +
          (remote.exists ? "\n云端版本 " + formatDetailDate(remote.updatedAt) : ""),
        "上传本机数据",
        remote.exists,
      ))
    )
      return setSupabaseStatus("已取消上传。");
    if (remote.exists) snapshot(remote.data, "上传前的云端副本 · " + config.data_namespace);
    const updatedAt = await writeSnapshot(config, remote);
    setSupabaseStatus(`本机数据已上传至 Supabase。\n云端更新时间：${formatDetailDate(updatedAt)}`, "success");
    showToast("云端数据上传成功");
  } catch (error) {
    setSupabaseStatus("上传失败：" + error.message, "error");
  }
}

export function renderSyncPage() {
  const config = getSupabaseConfig();
  const configured = !!(config.url && config.key);
  return `
    ${renderPageHeader("云端同步")}
    <section class="panel">
      <div class="panel-header"><div class="panel-title">Supabase 连接配置</div><span class="muted" id="syncBadge" style="font-size:12px">${connectedTarget === targetOf(config) ? "已连接" : configured ? "已配置" : "未连接"}</span></div>
      <div class="panel-body">
        <p class="muted" style="margin-top:0;line-height:1.7">所有设备填写相同的 Project URL 和 Publishable Key，使用相同命名空间同步同一份数据。不同命名空间的云端数据互不影响。</p>
        <div class="sync-grid">
          <div class="sync-field full"><label for="supabaseUrl">Project URL</label><input class="form-control" id="supabaseUrl" type="url" placeholder="https://xxxx.supabase.co" value="${escapeHTML(config.url || "")}"></div>
          <div class="sync-field full"><label for="supabaseKey">Publishable key / anon key</label><input class="form-control" id="supabaseKey" type="password" autocomplete="off" placeholder="sb_publishable_... 或 anon key" value="${escapeHTML(config.key || "")}"></div>
          <div class="sync-field full"><label for="supabaseNamespace">数据命名空间（可选，同一项目内区分多份数据）</label><input class="form-control" id="supabaseNamespace" maxlength="128" placeholder="default" value="${escapeHTML(config.data_namespace || "default")}"></div>
        </div>
        <div class="sync-actions" style="margin-top:12px"><button class="btn primary" id="saveSupabaseConfigBtn">保存并连接</button></div>
        <div class="sync-status ${supabaseStatusType}" role="status" id="supabaseSyncStatus" style="margin-top:13px">${escapeHTML(supabaseStatusMessage)}</div>
        <div class="sync-actions" style="margin-top:14px">
          <button class="btn" id="checkSupabaseBtn" ${configured ? "" : "disabled"}>检查云端版本</button>
          <button class="btn" id="downloadSupabaseBtn" ${configured ? "" : "disabled"}>下载云端数据</button>
          <button class="btn primary" id="uploadSupabaseBtn" ${configured ? "" : "disabled"}>上传本机数据</button>
        </div>
        <p class="sync-note">最近同步方向：${getSupabaseSyncMeta().direction || "暂无记录"}。同步采用手动上传 / 下载，并检查上次同步后的云端版本变化。若另一台设备已更新云端数据，会阻止直接覆盖。首次使用建议先导出本地 JSON 备份。</p>
      </div>
    </section>
    <section class="panel" style="min-width:0;overflow:hidden">
      <div class="panel-header"><div class="panel-title">首次使用：云端建表 SQL</div><button class="btn sync-copy" id="copySQL">复制 SQL</button></div>
      <div class="panel-body">
        <p class="muted" style="margin-top:0;line-height:1.7">在 Supabase 控制台打开 SQL Editor，新建查询并执行以下 SQL（只需执行一次）。之后回到本页填写 URL 和 Key 即可同步。</p>
        <pre class="sync-sql" id="sqlText">${escapeHTML(setupSQL)}</pre>
      </div>
    </section>
  `;
}

export function bindSyncPage() {
  on("copySQL", "click", async () => {
    try {
      await navigator.clipboard.writeText(setupSQL);
      showToast("SQL 已复制");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById("sqlText"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      showToast(document.execCommand("copy") ? "SQL 已复制" : "已选中 SQL，请手动复制");
    }
  });
  const fields = ["supabaseUrl", "supabaseKey", "supabaseNamespace"];
  const actions = ["checkSupabaseBtn", "downloadSupabaseBtn", "uploadSupabaseBtn"];
  for (const id of fields)
    on(id, "input", () => {
      for (const action of actions) document.getElementById(action).disabled = true;
      document.getElementById("syncBadge").textContent = "待保存";
      setSupabaseStatus("请先保存并连接。切换命名空间不会自动替换本机数据。");
    });
  const visibleTarget = targetOf(getSupabaseConfig());
  const runSync = (task) => async (event) => {
    const button = event.currentTarget;
    if (task !== configureSupabase && visibleTarget !== targetOf(getSupabaseConfig()))
      return setSupabaseStatus("其他窗口已切换同步目标，请刷新页面。", "warning");
    const controls = [...fields, ...actions, "saveSupabaseConfigBtn"].map((id) =>
      document.getElementById(id),
    );
    const original = button.textContent;
    button.textContent = "处理中…";
    button.setAttribute("aria-busy", "true");
    const previous = controls.map((el) => el.disabled);
    controls.forEach((el) => (el.disabled = true));
    try {
      await task();
    } finally {
      button.textContent = original;
      button.removeAttribute("aria-busy");
      controls.forEach((el, i) => (el.disabled = previous[i]));
    }
  };
  on("saveSupabaseConfigBtn", "click", runSync(configureSupabase));

  on("checkSupabaseBtn", "click", runSync(checkSupabaseRemote));
  on("downloadSupabaseBtn", "click", runSync(downloadSupabaseData));
  on("uploadSupabaseBtn", "click", runSync(uploadSupabaseData));
}
