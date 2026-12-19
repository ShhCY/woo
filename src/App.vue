<script setup lang="ts">
import { defineStore } from "pinia";
import { PanelLeft } from "lucide-vue-next";
const shell = defineStore("shell", { state: () => ({ collapsed: false }) })();
</script>
<template>
  <div class="app" :class="{ collapsed: shell.collapsed }">
    <aside class="sidebar" id="sidebar">
      <button
        class="fold"
        @click="shell.collapsed = !shell.collapsed"
        :aria-label="shell.collapsed ? '展开导航' : '收起导航'"
      >
        <PanelLeft :size="19" />
      </button>
      <div class="sidebar-scroll">
        <a class="brand" href="#home" aria-label="东西总览">
          <img
            class="brand-logo"
            :src="'/woo/assets/images/logo.svg'"
            alt="东西 Logo"
          />
          <span class="brand-text">东西</span>
        </a>
        <button class="nav-item active" data-page="home">
          <span>总览</span>
        </button>
        <button class="nav-item" data-page="search">搜索</button>
        <div class="nav-label system-nav-label">系统</div>
        <div id="systemNav" class="system-nav"></div>
        <button class="nav-item" id="createSystem">新建系统</button>
        <div class="sidebar-group">
          <div class="nav-label">配置</div>
          <button class="nav-item" data-page="tags"><span>标签</span></button>
          <button class="nav-item" data-page="attributes">
            <span>属性</span>
          </button>
        </div>
        <div class="sidebar-group">
          <div class="nav-label">记录</div>
          <button class="nav-item" data-page="archive">归档</button>
          <button class="nav-item" data-page="trash">回收站</button>
        </div>
        <div class="sidebar-group">
          <div class="nav-label">数据</div>
          <button class="nav-item" data-page="settings">
            <span>本地数据</span>
          </button>
          <button class="nav-item" data-page="sync">
            <span>云端同步</span>
          </button>
        </div>
        <div class="about-woo">
          <button
            class="nav-item"
            id="aboutWoo"
            type="button"
            aria-haspopup="dialog"
          >
            关于东西
          </button>
        </div>
      </div>
    </aside>

    <div class="mobile-sidebar-backdrop" id="mobileSidebarBackdrop"></div>

    <main class="main">
      <div class="content" id="appContent"></div>
    </main>
  </div>
</template>
