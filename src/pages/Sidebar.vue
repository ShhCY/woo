<script setup lang="ts">
import { openModal } from "../app/components/modal";
import IconButton from "../components/ui/IconButton.vue";
import { checkUpdate, checking } from "../app/pwa/update";

import {
  DialogRoot,
  DialogContent,
  DialogTitle,
  DialogPortal,
  DialogOverlay,
  DropdownMenuRoot,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuPortal,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "reka-ui";
import {
  ExternalLink,
  Settings,
  Keyboard,
  RefreshCw,
  Download,
  Info,
  X,
} from "@lucide/vue";
import { singleKeys } from "../composables/useShortcuts";

import { useLayout } from "../breakpoints";
const { desktop } = useLayout();

import NavigationButton from "./NavigationButton.vue";
import { computed, ref, nextTick, watch, useTemplateRef } from "vue";
import Sheet from "../components/ui/Sheet.vue";
import { useBackDismiss } from "../composables/useBackDismiss";

import { useShell, navigationFocus } from "../shell";

import { db } from "../app/core/database.ts";
import { compareOrder } from "../app/core/model.ts";
import { itemCount } from "../app/services/statistics.ts";

import { state } from "../app/state.ts";
import { navigate } from "../app/router.ts";
import { APP_VERSION, APP_AUTHOR } from "../app/config.ts";
import { installWoo, installed } from "../app/pwa/install.ts";
const shell = useShell();
const showing = ref(false);
useBackDismiss(showing, () => {
  showing.value = false;
});
const dropdown = ref(false),
  sheet = ref(false);
useBackDismiss(dropdown, () => {
  dropdown.value = false;
});
watch(desktop, () => {
  dropdown.value = false;
  sheet.value = false;
});
const settings = computed(() => [
  {
    id: "shortcuts",
    label: "快捷键",
    icon: Keyboard,
    run: () => openModal({ kind: "shortcuts" }),
  },
  {
    id: "checkUpdate",
    label: checking.value ? "正在检查…" : "检查更新",
    icon: RefreshCw,
    disabled: checking.value,
    run: () => checkUpdate(true),
  },
  {
    id: "installApp",
    label: installed.value ? "已安装" : "安装东西",
    icon: Download,
    disabled: installed.value,
    run: installWoo,
  },
  {
    id: "aboutWoo",
    label: "关于东西",
    icon: Info,
    run: () => {
      showing.value = true;
    },
  },
]);
async function mobileSettings() {
  shell.close();
  await nextTick();
  await navigationFocus.trigger(false);
  sheet.value = true;
}
async function select(run: () => unknown) {
  dropdown.value = false;
  sheet.value = false;
  await nextTick();
  focusTrigger();
  run();
}
const groups = {
  配置: { tags: "标签", attributes: "属性" },
  记录: { archive: "归档", trash: "回收站" },
  数据: { settings: "本地数据", sync: "云端同步" },
};
const systems = computed(() => {
  // 提交库存后从业务层读取新快照，避免为侧栏维护第二份库存。

  return db.systems
    .slice()
    .sort(compareOrder)
    .map((s) => ({ ...s, count: itemCount(s.id) }));
});
function go(page: string, id: string | null = null) {
  shell.close();
  navigate(page, id);
}
const settingsButton =
  useTemplateRef<InstanceType<typeof IconButton>>("settingsButton");
function focusTrigger() {
  if (desktop.value) settingsButton.value?.focus();
  else void navigationFocus.trigger(false);
}
const nav = useTemplateRef<HTMLElement>("nav");
function focusCurrent(event: Event) {
  const current = nav.value?.querySelector<HTMLElement>(
    '[aria-current="page"]',
  );
  if (current) {
    event.preventDefault();
    current.focus();
  }
}
</script>
<template>
  <component
    :is="desktop ? 'aside' : Sheet"
    v-bind="
      desktop
        ? {}
        : { title: '侧边导航栏', side: 'left', modelValue: shell.open }
    "
    @open-auto-focus="focusCurrent"
    @update:model-value="shell.open = $event"
    class="sidebar"
    id="sidebar"
    :class="{ 'mobile-open': !desktop && shell.open }"
  >
    <header class="sidebar-head">
      <a
        class="brand"
        href="#/"
        aria-label="东西总览"
        @click.prevent="go('home')"
        ><img
          class="brand-logo"
          :src="'/woo/assets/images/logo.svg'"
          alt="东西 Logo"
        /><span class="brand-text">东西</span></a
      >
      <div class="sidebar-tools">
        <DropdownMenuRoot v-if="desktop" v-model:open="dropdown" :modal="false">
          <DropdownMenuTrigger as-child
            ><IconButton
              ref="settingsButton"
              id="appSettings"
              label="设置"
              :hide-tooltip="dropdown"
              ><Settings :size="20" /></IconButton></DropdownMenuTrigger
          ><DropdownMenuPortal
            ><DropdownMenuContent
              class="woo-more settings-menu"
              side="bottom"
              align="end"
              :side-offset="8"
              :collision-padding="14"
              aria-label="设置"
            >
              <template v-for="action in settings" :key="action.id">
                <DropdownMenuSeparator
                  v-if="action.id === 'checkUpdate'"
                  class="settings-divider"
                />
                <DropdownMenuItem
                  :id="action.id"
                  class="settings-row"
                  :disabled="action.disabled"
                  @select="select(action.run)"
                >
                  <component :is="action.icon" :size="20" />{{ action.label }}
                  <kbd
                    v-if="action.id === 'shortcuts' && singleKeys"
                    aria-hidden="true"
                    >?</kbd
                  >
                </DropdownMenuItem></template
              >
            </DropdownMenuContent></DropdownMenuPortal
          >
        </DropdownMenuRoot>
        <IconButton
          v-else
          id="appSettings"
          label="设置"
          aria-haspopup="dialog"
          @click="mobileSettings"
          ><Settings :size="20" /></IconButton
        ><NavigationButton
          v-if="desktop ? !shell.collapsed : shell.open"
          inside
        />
      </div>
    </header>
    <div class="sidebar-scroll" ref="nav">
      <button
        v-for="(label, name) in { home: '总览', search: '搜索' }"
        :key="name"
        class="nav-item"
        :aria-current="state.page === name ? 'page' : undefined"
        :class="{ active: state.page === name }"
        :data-page="name"
        @click="go(name)"
      >
        {{ label }}
      </button>
      <div class="nav-label system-nav-label">系统</div>
      <div id="systemNav" class="system-nav">
        <button
          v-for="s in systems"
          :key="s.id"
          class="nav-item"
          :class="{
            active: state.systemId === s.id && state.page === 'system',
          }"
          :aria-current="
            state.systemId === s.id && state.page === 'system'
              ? 'page'
              : undefined
          "
          :data-system="s.id"
          @click="go('system', s.id)"
        >
          <span :data-overflow="s.name">{{ s.name }}</span><span
            class="nav-count"
            >{{ s.count }}</span
          >
        </button>
      </div>
      <div class="sidebar-group" v-for="(links, title) in groups" :key="title">
        <div class="nav-label">{{ title }}</div>
        <button
          v-for="(label, name) in links"
          :key="name"
          :data-page="name"
          class="nav-item"
          :aria-current="state.page === name ? 'page' : undefined"
          :class="{ active: state.page === name }"
          @click="go(name)"
        >
          {{ label }}
        </button>
      </div>
    </div>
  </component>
  <Sheet title="设置" class="settings-sheet" v-model="sheet">
    <header>
      <strong>设置</strong
      ><IconButton label="关闭" hide-tooltip @click="sheet = false"
        ><X :size="20"
      /></IconButton>
    </header>
    <template v-for="action in settings" :key="action.id">
      <hr class="settings-divider" v-if="action.id === 'checkUpdate'" />
      <button
        type="button"
        :id="action.id"
        class="settings-row"
        :disabled="action.disabled"
        @click="select(action.run)"
      >
        <component :is="action.icon" :size="20" />{{ action.label }}
      </button>
    </template>
  </Sheet>
  <DialogRoot v-model:open="showing"
    ><DialogPortal
      ><DialogOverlay class="modal-backdrop"
        ><DialogContent
          class="modal about-card about-dialog"
          :aria-describedby="undefined"
          @close-auto-focus.prevent="focusTrigger"
          ><DialogTitle class="about-heading">关于东西</DialogTitle>
          <div class="about-close">
            <IconButton hide-tooltip label="关闭" @click="showing = false"
              ><X :size="20"
            /></IconButton>
          </div>
          <div class="modal-body">
            <div class="about-brand">
              <img
                :src="'/woo/assets/images/logo.svg'"
                width="48"
                height="48"
                alt=""
              /><strong>东西 Woo</strong>
            </div>
            <dl>
              <dt>版本</dt>
              <dd class="app-version">v{{ APP_VERSION }}</dd>
              <dt>作者</dt>
              <dd>{{ APP_AUTHOR }}</dd>
              <dt>项目地址</dt>
              <dd>
                <a
                  href="https://github.com/ShhCY/woo"
                  target="_blank"
                  rel="noopener noreferrer"
                  >GitHub <ExternalLink :size="16"
                /></a>
              </dd>
            </dl></div></DialogContent></DialogOverlay></DialogPortal
  ></DialogRoot>
</template>
<style scoped>
.sidebar-tools {
  display: flex;
  gap: 4px;
  align-items: center;
}
.modal.about-card {
  position: relative;
  width: min(360px, calc(100vw - 24px));
  text-align: left;
}
.about-heading {
  margin: 0;
  padding: 18px 20px 0;
  font-size: 16px;
  font-weight: 600;
}
.about-close {
  position: absolute;
  right: 8px;
  top: 8px;
}
.about-card .modal-body {
  padding: 22px 20px 16px;
}
.about-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 20px;
}
.about-card dl {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  row-gap: 12px;
  margin: 20px 0 0;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}
.about-card dt {
  color: var(--muted);
}
.about-card dd {
  margin: 0;
  text-align: right;
  font-weight: 400;
}
.about-card a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--primary-text);
}
.settings-row:enabled:hover {
  background: var(--hover);
}
:global(.settings-menu) {
  width: calc(var(--sidebar-width) - 2 * var(--sidebar-padding) - 1px);
}
.settings-divider {
  height: 1px;
  margin: 5px 8px;
  border: 0;
  background: var(--line);
}
.settings-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: var(--menu-item-height);
  line-height: 20px;
  color: var(--text);
}
.settings-row svg {
  color: var(--icon-color);
}
.settings-row kbd {
  margin-left: auto;
  font: inherit;
  color: var(--muted);
}
:global(.settings-sheet) {
  padding: 10px 14px calc(14px + env(safe-area-inset-bottom));
  border-radius: 16px 16px 0 0;
}
.settings-sheet header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.settings-sheet header {
  padding-left: 12px;
}
.settings-sheet .settings-row {
  width: 100%;
  padding: 0 12px;
  background: transparent;
  border: 0;
  border-radius: var(--radius-md);
  min-height: 48px;
}
.settings-row:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>

<style>
.nav-label {
  color: var(--muted);
  font-size: var(--font-sm);
  letter-spacing: 0.08em;
  padding: 17px 10px 7px;
}
.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 11px;
  border: 0;
  background: transparent;
  color: var(--muted);
  border-radius: var(--radius-md);
  text-align: left;
  margin: 2px 0;
}
@media (hover: hover) {
  .nav-item:not(.active):hover {
    background: var(--hover);
  }
}
.nav-item.active {
  color: var(--primary-text);
}
.nav-count {
  margin-left: auto;
  color: var(--muted);
  font-size: var(--font-sm);
}
.system-nav {
  margin-top: 2px;
}
.sidebar-group {
  margin-top: var(--space-xl);
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
.brand {
  display: flex;
  align-items: center;
  padding: 0 10px var(--space-xl);
  font-weight: 700;
  text-decoration: none;
  color: var(--text);
  font-size: 24px;
  letter-spacing: 0.08em;
  gap: var(--space-md);
  padding-bottom: 26px;
}
.brand-logo {
  width: 45px;
  height: 45px;
  display: block;
  flex: none;
}
.system-nav-label {
  margin-top: var(--space-md);
  padding-top: 20px;
  border-top: 1px solid var(--line);
}
.sidebar-group .nav-label {
  padding-top: 0;
}
.system-nav .nav-item {
  padding-left: 11px;
}
.system-nav .nav-item span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 1023px) {
  .brand {
    justify-content: flex-start;
    padding: 0 10px var(--space-xl);
  }
  .nav-label {
    display: block;
  }
  .nav-item {
    justify-content: flex-start;
    padding: var(--space-md) 11px;
  }
}
@media (max-width: 767px) {
  .brand {
    font-size: 24px;
  }
}
.sidebar.woo-sheet[data-side="left"] {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 4010;
  max-height: 100dvh;
  height: 100dvh;
  border: 0;
  visibility: visible;
  transform: none;
  --bar-height: 52px;
  width: min(var(--sidebar-width), 86vw);
}
.sidebar {
  width: var(--sidebar-width);
  flex-shrink: 0;
  position: sticky;
  top: 0;
  background: var(--surface);
  border-right: 1px solid var(--line);
  height: 100dvh;
  padding: env(safe-area-inset-top) var(--sidebar-padding)
    env(safe-area-inset-bottom);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 0 0 var(--bar-height);
}
.sidebar-head .brand {
  padding: 0 8px;
}
.sidebar-head .brand-logo {
  width: 32px;
  height: 32px;
}
.sidebar-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-block: 10px;
}
@media (min-width: 1024px) {
  .collapsed .sidebar {
    display: none;
  }
}
@media (max-width: 767px) {
  .sidebar.woo-sheet[data-side="left"] {
    width: min(290px, 90vw);
  }
}
</style>
