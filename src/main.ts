import { toast } from "vue-sonner";
import { APP_VERSION } from "./app/config";
import { routes } from "./routes";
import { createApp } from "vue";
import { pinia } from "./pinia";
import { scrollMain } from "./composables/mainScroll";

import "./shell.css";

async function boot() {
  const { default: App } = await import("./App.vue");
  const app = createApp(App).use(pinia).use(routes);
  await routes.isReady();
  const { initNavigation } = await import("./app/router");
  const scroll = await initNavigation();
  app.mount("#woo");
  await import("./app/main.ts");
  let top = scroll;
  try {
    const key = "woo_update_scroll";
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    const saved = JSON.parse(raw || "null");
    if (saved?.url === location.href && Number.isFinite(saved.top)) {
      top = saved.top;
      const build = document.querySelector<HTMLMetaElement>(
        'meta[name="woo-build"]',
      )?.content;
      // Earlier controllers stored only the route and scroll position on activation.
      const legacy =
        saved.version === undefined &&
        saved.build === undefined &&
        !saved.target;
      const switched =
        saved.build &&
        saved.build !== build &&
        saved.version &&
        saved.version !== APP_VERSION &&
        (!saved.target || saved.target === build);
      if (build && (legacy || switched))
        toast.success("已更新至 v" + APP_VERSION, {
          id: "woo-update",
          duration: 3000,
        });
    }
  } catch {
    /* Storage may be disabled. */
  }
  scrollMain(top);
}
boot().catch((error) => {
  document.body.textContent = "启动失败，已保留原数据。" + error.message;
});
