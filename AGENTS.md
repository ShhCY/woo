# Woo 开发约定

先读 README.md 和 docs/项目架构.md。界面修改参考 docs/UI设计规范.md，库存变更检查 docs/数据模型.md、docs/数据安全规范.md。

- 新组件采用 Vue 3、严格 TypeScript 和共享样式。保持 strict 开启和 allowJs 关闭。弹窗和表单使用 Vue 模板与组件局部草稿，不拼接 HTML。
- 库存修改只通过 updateDB 或 replaceDB。保留数据模型版本、关联校验和原文备份。禁止使用真实库存、密钥或线上命名空间测试。
- 跨系统操作必须验证属性保留、数量守恒、失败回滚和并发冲突。嵌套创建要验证父表单草稿与焦点恢复。
- 只使用 Woo 存储键和 V2 模型。禁止清空站点数据或删除旧库存来处理冲突。
- 使用 Node 24。依次运行 npm ci、npm run typecheck、npm run lint、npm run build、npm test、npx playwright test 和 git diff --check。浏览器测试需要 Chromium 与 WebKit，并检查主要页面 axe 结果、布局基线及库存写入保护。
- 修改弹窗或树控件时验证 320px 和 1280px 的边界、根列表默认边距、全部分类与各层对齐、长文本、方向键和触屏热区。截图差异需先检查原因，禁止直接覆盖基线以消除失败。
- 通用操作优先复用现有组件与 VueUse。记录排序按实际时间戳和中文自然顺序，导出统一调用 downloadJSON。docs 只写现行规范，发布历史写入 CHANGELOG.md。
- 测试 /woo/ 子路径、离线启动、导航回退、触控与键盘操作。发布前同步应用版本、包版本与 CHANGELOG.md。不得发布未完成分支。
- 新增草稿和批量选择用 useUpdateGuard 标识忙碌状态，异步库存操作用 protectOperation 覆盖全程。修改 PWA 时验证跨构建升级、跨窗口草稿保护、资源损坏回退和离线重启。

## 组件与状态
先查 shadcn-vue、Reka UI、VueUse 和 Lucide。组件复用 src/components/ui，保留上游许可。页面由 RouterView 管理，库存类型从 Zod 推导，页面禁止直接访问 localStorage 或强制重建视图。

## 长期开发原则

1. 统一风格。相同功能使用相同的组件、布局和交互。
2. 如无必要，勿增实体。不增加缺乏明确价值的功能、控件、依赖和抽象层。
3. 优先复用。通用能力优先采用成熟组件库，业务专属逻辑由 Woo 实现。
4. 数据优先。迁移、界面调整和性能优化都必须保证库存数据安全。
5. 文案克制。只展示当前操作需要的信息，避免重复提示。删除、覆盖和同步冲突必须明确范围、后果及恢复方式。


- App 持有主滚动区域的引用。跨页面逻辑使用共享滚动和弹层回调，不依赖 DOM 选择器；按职责维护 shell 样式和共享主题变量。
