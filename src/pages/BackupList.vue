<script setup>
import { STORAGE_KEY } from "../../js/config.js";
import { db, replaceDB, loadWarning } from "../../js/core/database.js";
import { backups, snapshot, forgetBackup } from "../../js/core/backups.js";
import { difference, migrate } from "../../js/core/lifecycle.js";
import { validateImportedDB } from "../../js/core/validation.js";
import { ask, reportError } from "../../js/components/feedback.js";
import { showToast } from "../../js/components/toast.js";

import { render } from "../../js/view.js";

import { shallowRef, onMounted } from "vue";
const entries = shallowRef([]);
const message = shallowRef("正在读取备份…");
async function draw() {
  entries.value = await backups();
  message.value = "暂无备份";
}
onMounted(() =>
  draw().catch((err) => (message.value = "备份库暂不可用：" + err.message)),
);
function count(b) {
  try {
    return JSON.parse(b.raw).items.length + " 条记录";
  } catch {
    return "原始文件";
  }
}
const size = (b) => Math.ceil(new Blob([b.raw]).size / 1024);
async function manual() {
  try {
    snapshot(
      loadWarning ? localStorage.getItem(STORAGE_KEY) : db,
      "手动备份",
      "manual",
    );
    await draw();
  } catch (err) {
    reportError(err.message);
  }
}
async function action(b, op) {
  try {
    if (op === "导出") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([b.raw], { type: "application/json" }),
      );
      a.download = "东西备份-" + b.id + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } else if (op === "删除") {
      if (await ask("永久删除此备份？", "删除", true)) {
        await forgetBackup(b.id);
        await draw();
      }
    } else {
      const next = migrate(JSON.parse(b.raw));
      validateImportedDB(next);
      if (
        await ask(
          "恢复此备份并覆盖本机库存？\n" + difference(db, next),
          "恢复",
          true,
        )
      ) {
        replaceDB(next, "恢复备份前");
        render();
        showToast("备份已恢复");
      }
    }
  } catch (err) {
    reportError(err.message);
  }
}
async function audit() {
  try {
    const next = loadWarning
        ? migrate(JSON.parse(localStorage.getItem(STORAGE_KEY)))
        : structuredClone(db),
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
}
</script>
<template>
  <div class="actions">
    <button class="btn" id="manualBackup" @click="manual">手动备份</button
    ><button class="btn" id="auditDB" @click="audit">检查完整性</button>
  </div>
  <div id="backups">
    <div v-if="!entries.length">{{ message }}</div>
    <div v-for="b in entries" :key="b.id" class="management-row">
      <div>
        {{ b.reason }} · {{ new Date(b.time).toLocaleString() }}<br />{{
          count(b)
        }}
        · {{ size(b) }} KB
      </div>
      <div class="row-actions">
        <button
          v-for="op in ['导出', '恢复', '删除']"
          :key="op"
          class="btn small"
          :data-id="b.id"
          @click="action(b, op)"
        >
          {{ op }}
        </button>
      </div>
    </div>
  </div>
</template>
