import { createRouter, createWebHashHistory } from "vue-router";
export const routes = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "home",
      component: () => import("./pages/Overview.vue"),
    },
    {
      path: "/search",
      name: "search",
      component: () => import("./pages/Overview.vue"),
    },
    {
      path: "/systems/:id",
      name: "system",
      component: () => import("./pages/System.vue"),
    },
    {
      path: "/archive",
      name: "archive",
      component: () => import("./pages/Records.vue"),
    },
    {
      path: "/trash",
      name: "trash",
      component: () => import("./pages/Records.vue"),
    },
    {
      path: "/tags",
      name: "tags",
      component: () => import("./pages/Definitions.vue"),
    },
    {
      path: "/attributes",
      name: "attributes",
      component: () => import("./pages/Definitions.vue"),
    },
    {
      path: "/settings",
      name: "settings",
      component: () => import("./pages/LocalData.vue"),
    },
    {
      path: "/sync",
      name: "sync",
      component: () => import("./pages/CloudSync.vue"),
    },
    { path: "/:fallback(.*)*", redirect: "/" },
  ],
});
