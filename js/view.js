// main 注册页面渲染入口，表单无需反向依赖页面模块。
export let render, refreshSystemPage;
export function registerViews(renderApp, renderSystem) {
  render = renderApp;
  refreshSystemPage = renderSystem;
}
