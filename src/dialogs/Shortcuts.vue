<script setup lang="ts">
import Frame from "./Frame.vue";
import { Switch } from "../components/ui/switch";
import { keys, singleKeys } from "../composables/useShortcuts";
const groups = {
  全局: ["n", "/", "[", "?"],
  系统: ["f", "s", "v", "b"],
  物品详情: ["e", "d"],
} as const;
const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
</script>
<template>
  <Frame title="快捷键">
    <div class="shortcuts">
      <label
        >单键快捷键<Switch aria-label="单键快捷键" v-model="singleKeys"
      /></label>
      <p>
        全局搜索<kbd>{{ modifier }} + K</kbd>
      </p>
      <p>
        保存表单<kbd>{{ modifier }} + Enter</kbd>
      </p>
      <p>
        批量模式全选<kbd>{{ modifier }} + A</kbd>
      </p>
      <p>关闭或退出<kbd>Esc</kbd></p>
      <template v-if="singleKeys">
        <section v-for="(list, title) in groups" :key="title">
          <h3 class="muted">{{ title }}</h3>
          <p v-for="key in list" :key="key">
            {{ keys[key] }}<kbd>{{ key.toUpperCase() }}</kbd>
          </p>
        </section>
      </template>
    </div>
  </Frame>
</template>
<style scoped>
.shortcuts :is(p, label) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  gap: 8px;
  margin: 0;
}
.shortcuts h3 {
  font-size: 13px;
  margin: 14px 0 4px;
}
kbd {
  background: var(--hover);
  border-radius: 5px;
  padding: 2px 8px;
}
</style>
