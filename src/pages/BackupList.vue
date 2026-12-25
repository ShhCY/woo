<script setup lang="ts">
import { formatDetailDate } from "../app/utils/date";
import { protectOperation } from "../app/pwa/guards";

import { Button } from "../components/ui/button";

import { readRaw } from "../app/repositories/inventory";
import { db, replaceDB, loadWarning } from "../app/core/database.ts";
import {
  backupWarning,
  backups,
  snapshot,
  forgetBackup,
} from "../app/repositories/backups.ts";
import { difference } from "../app/core/lifecycle.ts";
import { validateImportedDB } from "../app/core/validation.ts";
import { showToast, ask, reportError } from "../app/components/feedback.ts";

import { toRaw, shallowRef, onMounted } from "vue";
const entries = shallowRef<Backup[]>([]);
const message = shallowRef("正在读取备份…");
async function draw() {
  entries.value = await backups();
  message.value = "暂无备份";
}
async function retry() {
  try {
    await draw();
  } catch {
    backupWarning.value = "备份库暂不可用，请检查浏览器存储权限后重试。";
  }
}
onMounted(retry);
function count(b: Backup) {
  try {
    return JSON.parse(b.raw).items.length + " 条记录";
  } catch {
    return "原始文件";
  }
}
const size = (b: Backup) => Math.ceil(new Blob([b.raw]).size / 1024);
async function manual() {
  try {
    snapshot(loadWarning ? readRaw()! : db, "手动备份", "manual");
    await draw();
  } catch (err) {
    reportError(err instanceof Error ? err.message : String(err));
  }
}
function action(b: Backup, op: string) {
  return protectOperation(() => perform(b, op));
}
async function perform(b: Backup, op: string) {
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
      const next = JSON.parse(b.raw);
      validateImportedDB(next);
      if (
        await ask(
          "恢复此备份并覆盖本机库存？\n" + difference(db, next),
          "恢复",
          true,
        )
      ) {
        if (
          !next.items.length &&
          db.items.length &&
          !(await ask("备份中没有物品，将清空本机物品。", "仍然恢复", true))
        )
          return;
        replaceDB(next, "恢复备份前");
        await draw();
        showToast("备份已恢复");
      }
    }
  } catch (err) {
    reportError(err instanceof Error ? err.message : String(err));
  }
}
async function audit() {
  try {
    const next: Inventory = loadWarning
        ? JSON.parse(readRaw()!)
        : structuredClone(toRaw(db)),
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
      await draw();
    }
  } catch (err) {
    reportError(
      "请核对原始数据或选择有效备份：" +
        (err instanceof Error ? err.message : String(err)),
    );
  }
}
</script>
<template>
  <div class="actions">
    <Button variant="ghost" class="btn" id="manualBackup" @click="manual"
      >手动备份</Button
    ><Button variant="ghost" class="btn" id="auditDB" @click="audit"
      >检查完整性</Button
    >
  </div>
  <div v-if="backupWarning" role="alert">
    {{ backupWarning
    }}<Button variant="ghost" class="btn" @click="retry">重试</Button>
  </div>
  <div id="backups">
    <div v-if="!entries.length">{{ message }}</div>
    <div v-for="b in entries" :key="b.id" class="management-row">
      <div>
        {{ b.reason }} · {{ formatDetailDate(b.time) }}<br />{{ count(b) }} ·
        {{ size(b) }} KB
      </div>
      <div class="row-actions">
        <Button
          variant="ghost"
          v-for="op in ['导出', '恢复', '删除']"
          :key="op"
          class="btn small"
          :data-id="b.id"
          @click="action(b, op)"
        >
          {{ op }}
        </Button>
      </div>
    </div>
  </div>
</template>
