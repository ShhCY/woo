import { createRouter, createWebHashHistory } from "vue-router";
export const routes = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", name: "home", children: [] },
    { path: "/systems/:id", name: "system", children: [] },
    ...[
      "search",
      "archive",
      "trash",
      "settings",
      "sync",
      "tags",
      "attributes",
    ].map((name) => ({ path: "/" + name, name, children: [] })),
    { path: "/:fallback(.*)*", redirect: "/" },
  ],
});
