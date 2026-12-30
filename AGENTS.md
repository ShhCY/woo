# 东西 Woo

本地优先的个人物品管理 PWA，支持手动 Supabase 同步。按任务查阅下表，变更规则时同步维护对应文档。

| 任务 | 参考 |
| --- | --- |
| 本地运行、首次连接 | [README](README.md) |
| 模块边界、路由、PWA、发布与回滚 | [项目架构](docs/项目架构.md) |
| 页面、组件、交互与验收 | [UI 设计规范](docs/UI设计规范.md) |
| 字段、统计、生命周期、跨系统移动 | [数据模型](docs/数据模型.md) |
| 写入、备份、覆盖、同步与故障恢复 | [数据安全规范](docs/数据安全规范.md) |

## 长期开发原则

1. **统一风格**。相同操作共用组件、布局、交互和文案。
2. **如无必要，勿增实体**。用布局、留白和即时反馈引导操作，避免重复控件和无用抽象。
3. **优先复用**。先查项目已有实现，再查 shadcn-vue、Reka UI、VueUse 和 Lucide。保留上游许可。
4. **数据优先**。保留 V2 模型、Woo 存储键和库存原文。禁止用清空站点数据解决冲突或更新问题。
5. **文案克制**。只展示当前操作需要的信息。危险操作说清范围、后果和恢复方式。

## 不可忽略的约束

- 使用 Vue 3 和严格 TypeScript，保持 `allowJs: false`。库存类型从 [Zod 模型](src/schema.ts) 推导。
- 库存变更只走 `updateDB` 或 `replaceDB`。草稿、批量选择及异步操作须按原因接入[更新保护](docs/项目架构.md#pwa-与更新)。修改更新流程时验证多窗口等待、同版本重部署及新版启动反馈。
- 修改分类、移动或恢复时，覆盖系统直属物品、无效引用及跨系统同为未分类的情况，遵循[数据模型](docs/数据模型.md)。
- 修改[侧栏](src/pages/Sidebar.vue)时复用顶部图标按钮，桌面菜单与移动面板共用操作定义，验证键盘、触控、关闭后的焦点及独立安装模式。
- 表单选择优先用 Reka UI 触发器与局部状态，接入返回键处理。全局菜单仅协调跨行或跨组件操作。
- 业务按钮用 Button 变体，控件和菜单尺寸使用主题变量。样式调整同时验证桌面、窄屏和触屏。
- Toast 统一走 [showToast](src/app/components/feedback.ts)，按操作结果选择语义和图标。检查更新时按构建判断是否最新。
- 快捷键通过[统一入口](src/composables/useShortcuts.ts)分发，按[UI 规范](docs/UI设计规范.md)检查输入、弹层和选择范围。
- 测试仅用隔离环境、虚构库存和模拟同步服务，禁用真实密钥和线上命名空间。
- `docs/` 只保留现行规范。同一规则在一处详述，其他文档链接引用。版本历史仅写入 [CHANGELOG](CHANGELOG.md)。

## 验证

按变更范围选择专项检查。发布前用 Node.js 24 完整验证。单元测试检查构建产物，浏览器测试使用 Vite Preview，两者都需要最新的 `dist/`。

```sh
npm ci
npm run typecheck
npm run lint
npm run build
npm test
npm run test:e2e
git diff --check
```

浏览器测试覆盖 Chromium 和 WebKit。缺少运行环境时执行 `npx playwright install --with-deps chromium webkit`。报告实际检查范围，区分模拟视口和真机验收。
