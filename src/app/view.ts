// main 注册页面渲染入口，表单无需反向依赖页面模块。
export let render: () => void, refreshSystemPage: () => void;
export function registerViews(renderApp: () => void, renderSystem: () => void) {
  render = renderApp;
  refreshSystemPage = renderSystem;
}
