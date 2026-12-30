import { restoreUpdatePosition } from "./app/pwa/updateFeedback";
import { routes } from "./routes";
import { createApp } from "vue";
import { pinia } from "./pinia";
import { scrollMain } from "./composables/mainScroll";

import "./styles/index.css";

async function boot() {
  const { default: App } = await import("./App.vue");
  const { initializeInventory } = await import("./app/core/database");
  await initializeInventory();
  const app = createApp(App).use(pinia).use(routes);
  await routes.isReady();
  const { initNavigation } = await import("./app/router");
  const scroll = await initNavigation();
  app.mount("#woo");
  await import("./app/main.ts");
  scrollMain(restoreUpdatePosition(scroll));
}
boot().catch((error) => {
  document.body.textContent = "启动失败，已保留原数据。" + error.message;
});
