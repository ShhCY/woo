<script setup lang="ts">
import { Button } from "../components/ui/button";

import { useLayout } from "../breakpoints";
const { desktop } = useLayout();

import NavigationButton from "./NavigationButton.vue";
import {
  DialogRoot,
  DialogContent,
  DialogTitle,
  DialogPortal,
  DialogOverlay,
  FocusScope,
} from "reka-ui";

import { computed, ref } from "vue";
import { X } from "@lucide/vue";
import { useShell } from "../shell";

import { db } from "../app/core/database.ts";
import { compareOrder } from "../app/core/model.ts";
import { itemCount } from "../app/services/statistics.ts";

import { state } from "../app/state.ts";
import { navigate } from "../app/router.ts";
import { APP_VERSION, APP_AUTHOR } from "../app/config.ts";
import { installWoo } from "../app/pwa/install.ts";
const shell = useShell();
const showing = ref(false);
function showAbout() {
  showing.value = true;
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
function focusTrigger() {
  if (document.getElementById("installDone")) return;
  const id = !desktop.value ? "mobileMenuBtn" : "aboutWoo";
  document.getElementById(id)?.focus({ preventScroll: true });
}
</script>
<template>
  <FocusScope
    as-child
    :trapped="shell.open"
    :loop="shell.open"
    @mount-auto-focus.prevent
    ><aside class="sidebar" id="sidebar" :class="{ 'mobile-open': shell.open }">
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
        <NavigationButton
          v-if="desktop ? !shell.collapsed : shell.open"
          inside
        />
      </header>
      <div class="sidebar-scroll">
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
            <span>{{ s.name }}</span><span class="nav-count">{{
              s.count
            }}</span>
          </button>
        </div>
        <div
          class="sidebar-group"
          v-for="(links, title) in groups"
          :key="title"
        >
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
        <div class="about-woo">
          <button
            class="nav-item"
            id="aboutWoo"
            type="button"
            aria-haspopup="dialog"
            @click="
              shell.close();
              showAbout();
            "
          >
            关于东西
          </button>
        </div>
      </div>
    </aside></FocusScope
  >
  <div
    class="mobile-sidebar-backdrop"
    id="mobileSidebarBackdrop"
    :class="{ active: shell.open }"
    @click="shell.close()"
  ></div>
  <DialogRoot v-model:open="showing"
    ><DialogPortal
      ><DialogOverlay class="modal-backdrop"
        ><DialogContent
          class="modal about-card about-dialog"
          :aria-describedby="undefined"
          @close-auto-focus.prevent="focusTrigger"
          ><div class="modal-header">
            <DialogTitle class="modal-title">关于东西</DialogTitle>
            <button aria-label="关闭" class="icon-btn" @click="showing = false">
              <X :size="18" />
            </button>
          </div>
          <div class="modal-body">
            <div class="about-brand">
              <img
                :src="'/woo/assets/images/logo.svg'"
                width="54"
                height="54"
                alt=""
              />
              <div>
                <strong
                  >东西
                  <small class="muted app-version"
                    >v{{ APP_VERSION }}</small
                  ></strong
                ><span class="muted">作者 · {{ APP_AUTHOR }}</span>
              </div>
            </div>
            <p>
              按系统和分类整理个人物品，用标签和自定义属性记录细节，随时查看哪些物品需要添置、更换或归档，哪些仍在闲置。
            </p>
            <p>支持离线使用、JSON 备份和 Supabase 多设备同步。</p>
          </div>
          <div class="modal-footer">
            <Button
              variant="ghost"
              class="btn primary"
              id="installApp"
              @click="
                showing = false;
                installWoo();
              "
            >
              安装东西
            </Button>
          </div>
        </DialogContent></DialogOverlay
      ></DialogPortal
    ></DialogRoot
  >
</template>
<style scoped>
.about-card {
  width: min(440px, calc(100vw - 24px));
}
</style>
