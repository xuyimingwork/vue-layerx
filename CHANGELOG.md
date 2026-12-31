# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Naive UI Playground** — README 与文档站增加 Naive UI 在线示例链接。

### Changed

- **异步组件文档** — 「用法」与「API」补充 `defineAsyncComponent` 作为内容组件的写法与说明，cookbook「异步内容」补充示例。

## [1.4.1] - 2026-12-29

### Changed

- **官网启用独立域名** — 官网现已迁移至 [`https://vue-layerx.js.org/`](https://vue-layerx.js.org/)，并同步更新 Changelog、LLMs 文档及 npm `homepage` 中的相关链接。

### Fixed

- **Element Plus Playground 链接失效** — 原 Playground 地址已不能用，README / 文档中的示例改为 `https://run.element-plus.org/`。

### Notes

- Install: `pnpm add vue-layerx@1.4.1` or `vue-layerx@latest`
- 无公开 API breaking；运行时行为与 1.4.0 相同。

## [1.4.0] - 2026-12-28

### Added

- **`createLayerLink`** — 读取内容组件声明的容器侧配置：内容组件照常通过 `defineLayer` / `LayerTemplate` 声明容器侧配置（容器 props / slots），无需打开弹层，同一 link 下的组件即可读取这些配置，或用 `LinkContainer` 按这些配置渲染容器组件；link 只用到容器 props / slots，`component` / `model` 不参与（容器组件由 `LinkContainer` 的 `:as` 决定）。
  - `LinkContent` 渲染内容组件（`:as` 为组件、已注册组件名，Vue 3 还可传 VNode 如 `RouterView` 插槽的 `Component`；Vue 2 可传 `RouterView` 组件本身），并使其声明的容器侧配置可被同一 link 下的组件读取。
  - `LinkContainer` 渲染容器组件（`:as` 支持同上）：用内容组件声明的容器 props / slots 渲染该容器组件，本地同名 attrs / slots 覆盖这些配置。内容组件与读取方无需嵌套，`LinkContainer` 可选。
  - `LinkSlot` 按 `name` 渲染内容组件声明的容器具名插槽；无声明时回落到自身 `default` 插槽（Vue 2 下多节点回落会规范化为单根包裹）。
  - `getLinkProp(name, default?)` 按 `name` 读取内容组件声明的容器 prop：仅 `undefined` 回落 `default`，`null` 原样返回。
  - `getLink()` 读取内容组件声明的全部容器 `props` / `slots`（无声明时为空对象，不做默认值回落）；`props` / `slots` 为 getter，需直接读取以保持响应式。
  - 一条 link 同一时刻只有当前激活的 `LinkContent` 声明的配置生效：被 `KeepAlive` 缓存的内容失活时，link 清空当前配置，再激活时恢复其自身声明。
- **`LayerLink` / `LinkAs` / `LinkData` / `LinkPropGetter`** — `createLayerLink` 相关类型；公开导出。

### Fixed

- **`container.model` 为空字符串时回落默认显隐字段** — 配置 `model: ''` 时改用默认 `modelValue`（Vue 2 为 `value`），不再把它直接作为显隐 prop 名。
- **`LayerConfirmError` 空 `message` 回落默认文案** — 传入 `message: ''` 时改用内置默认消息，不再抛出空消息的 Error。
- **Vue 2 Host 构造器解析** — 只取 `host.$root.constructor`，不再回落到 `host.constructor`（宿主组件自身的 `Vue.extend` 子类会带上该组件的 options）；取不到时回落到包内解析出的 Vue 构造器。

### Notes

- Install: `pnpm add vue-layerx@1.4.0` or `vue-layerx@latest`
- 本条目为累计改动（自 1.3.3，含 1.4.0-beta.1 / 1.4.0-beta.2 的全部内容）
- 无公开 API breaking（相对 1.3.3）；`createLayerLink` 为新增 API，既有 `useLayer` / `createLayer` / `defineLayer` / `LayerTemplate` 写法无需迁移。

## [1.4.0-beta.2] - 2026-12-24

### Added

- **`getLink`** — `createLayerLink` 新增整组读取入口：`getLink().props` / `getLink().slots` 返回当前投递出的容器 props / slots（无投递时均为空对象，不做默认值回落），供 `v-bind` 透传、`h(Comp, props, slots)` 转发或判断具名槽是否存在。`props` / `slots` 为 getter，需在读取处直接取用（解构为当次快照）以保持响应式；与 `getLinkProp` / `LinkSlot` 分工：后者是带默认值 / 回落的位置化消费入口。
- **`LinkData`** — `getLink()` 返回值类型；公开导出。

### Fixed

- **`getLinkProp` 保留 `null`** — 仅在投递值为 `undefined` 时回落 `defaultValue`；投递的 `null` 原样返回（不再被 `??` 当成缺失）。
- **Vue 2 下 `LinkSlot` 回落多节点根** — 无投递时回落到自身 `default` 插槽，多节点回落现在会被规范化为单根包裹，避免 Vue 2 多根限制；同时按 key 判断投递槽是否存在，投递了空插槽时不再误回落。内部 `compat` 的 `toComponentRoot` 更名为 `normalizeComponentRoot`（无公开 API 变更）。
- **`container.model` 为空字符串时回落默认 `modelValue`** — `bindLayer` 改为 `container.model || DEFAULT_CONTAINER_MODEL`，空串 `model: ''` 不再直接作为显隐 prop 名。
- **`LayerConfirmError` 空 `message` 回落默认文案** — 传入 `message: ''` 时改用内置默认消息，而非抛出空消息的 Error。

### Changed

- **`createLayerLink` 文档术语** — 「投影」统一改称「投递」（`LinkContainer` 接收投递的配置、`getLink` / `getLinkProp` / `LinkSlot` 读取投递出的配置），公开 API 不变。

### Notes

- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.4.0-beta.2`
- 无公开 API breaking（相对 1.4.0-beta.1）；新增 `getLink` / `LinkData`，修复 `getLinkProp` 对 `null` 的处理、Vue 2 下 `LinkSlot` 多节点回落及空 `model` / `message` 回落；稳定后发布 `1.4.0`

## [1.4.0-beta.1] - 2026-12-24

### Added

- **`createLayerLink`** — `LinkContent` 承接 `defineLayer`，`LinkContainer` 投影剥出的容器 props / slots，`LinkSlot` / `getLinkProp` 按需读取剥出的容器槽与 prop，便于把同一份内容声明投到独立容器上。`LinkContainer` 本地 attrs / slots 覆盖投影。
- **`LinkContent` / `LinkContainer` 的 `:as`** — Vue 3 可直接传入 VNode（含 `RouterView` 插槽的 `Component`）。克隆该 vnode 并保留其上的 props、ref 与 vnode hook；Link 上的 attrs 覆盖同名 props。Vue 2 可把 `RouterView` 组件本身传给 `:as`。
- **`LayerLink`** — `createLayerLink` 返回值类型；公开导出。
- **`getLinkProp`** — 按 `name` 读取剥出的 `defineLayer` 容器 prop，支持 `getLinkProp(name, default)` 缺省值；与 `LinkSlot` 一起提供「任意位置读取容器数据」的入口。
- **`demos-admin`** — 后台用户管理场景：同一 Content 只投 `actions`，详情页 / Dialog / Drawer 分别落到底部浮动 toolbar、footer、header-end。
- **`demos-vue2`** — hash 路由示例：列表页普通 `<RouterView />`，详情页 `LinkContent :as="RouterView"`。

### Fixed

- **`createLayerLink` KeepAlive 投影生命周期** — 每个 `LinkContent` 按 setup scope 独立持有 define store，只投影当前激活内容；被 `KeepAlive` 缓存的内容失活时清空投影，再激活时恢复原内容的 `defineLayer` / `LayerTemplate` 配置，修复缓存内容切换后投影残留或无法恢复。

### Notes

- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.4.0-beta.1`
- 无公开 API breaking（相对 1.3.3）；`createLayerLink` 为新增 API，beta 期命名与投影语义仍可能调整，稳定后发布 `1.4.0`

## [1.3.3] - 2026-12-23

### Changed

- **`defineLayer` 内容根改为只认 slot 标记** — 渲染 content 时只注入 noop slot `VUE_LAYERX_CONTENT`，不再往 attrs 打同名 prop。fragment 内容根不再因此告警，标记也不会落到 DOM。透明包装转发 slots 即可；请勿占用该插槽名，也勿把内容根 slots 整包转给会调用 `defineLayer` 的后代。详见 ADR 0016。
- **内部 compat 分端**（无公开 API 变更）— `toValue` / `set` / `del` 从共用 `polyfill.ts` 拆到 `compat/vue2` 与 `compat/vue3`。Vue 3 使用官方 `toValue`；Vue 2.7 仍用库内 polyfill 与 `Vue.set` / `Vue.delete`。
- **内部渲染策略目录**（无公开 API 变更）— `runtime/render` 按 `nested` / `teleport` 分目录；策略从 `@/compat` 取 `h`。详见 ADR 0018。
- **内部渲染文件与 vnode 工厂**（无公开 API 变更）— `runtime/render` 改为 `nested.ts` / `teleport.ts`；`createLayerVNode` / `createLayerContentVNode` 落在 `runtime/layer-vnode.ts`。详见 ADR 0019。

### Notes

- Install: `pnpm add vue-layerx@1.3.3` or `vue-layerx@latest`
- 无公开 API breaking；普通 content 无需改动。透明包装转发 slots 即可（1.3.1 起已须转发 slots）。详见 ADR 0016。

## [1.3.2] - 2026-12-21

### Fixed

- **Vapor content 上 `defineLayer` 无效** — 内容根注册不再依赖 `getCurrentInstance`（Vue 3.6 Vapor 中该 API 返回 `null`）。`title` / `closeOn` / `LayerTemplate` 在 Vapor content 的 `setup` 中与 vdom 一样生效。

### Changed

- **文档站生成页不再入库** — 用法 / 对比 / API 页面与 ApiRef JSON 改为 gitignored 构建产物，由 `docs:sync` / 文档站构建写出。`README.md` / `README.en.md` 仍入库，便于在 GitHub / npm 上直接阅读。

### Notes

- Install: `pnpm add vue-layerx@1.3.2` or `vue-layerx@latest`
- 无公开 API breaking

## [1.3.1] - 2026-12-17

### Fixed

- **`defineLayer` 在 async / 透明 HOC 内层无效** — 现可用 `defineAsyncComponent` 直接作 layer content，内层 `defineLayer`（title / `closeOn` / footer 等）会生效。若用透明 HOC 包一层，须同时转发 attrs 与 slots，内层才会生效（ADR 0016）。
- **`open` / `confirm` / `clone` / `defineLayer` 的 `component` 类型** — 公开配置字段与 `createLayer` / `useLayer` 第一参对齐为内部 `AnyComponent`（含已注册字符串名）；此前文档写 `Component | string`，类型却用 Vue `Component` 导致字符串名需 `as never`。

### Changed

- **Content 根会收到保留 prop / slot** — 渲染时注入同名 `VUE_LAYERX_CONTENT`（用于识别内容根）。请勿占用该名；单元素根时可能出现在 DOM 上。

### Notes

- Install: `pnpm add vue-layerx@1.3.1` or `vue-layerx@latest`
- 无公开 API breaking；普通 content 无需改动。透明包装的转发约定见上方 Fixed。详见 ADR 0016。

## [1.3.0] - 2026-12-16

### Added

- **`LayerInstance.confirming`** — 只读 getter：处于 `confirm` / `$confirm` 会话时为 `true`，普通 `open` 为 `false`。可直接用于模板、`computed` 或 `watch(() => dialog.confirming)`（ADR 0015）。为 `true` 时，`open` / `$open` 仍会被忽略；再次 `confirm` / `$confirm` 仍会 reject `busy`。
- **字符串组件名** — `container` / `content` 的 `component` 可写已注册的组件名，解析方式与调用处模板写 `<Xxx>` 一致（本地 + 全局；Pascal / camel / kebab）。未注册则当作元素标签。本地注册只在 Host 侧解析；容器 / 内容内部仍依赖全局注册。Vue 2.7 与 Vue 3 行为一致。
- **`llms.txt` / `llms-full.txt`** — 随 npm 包与文档站发布，方便编码助手检索。`llms.txt` 为索引摘要（Key facts、心智模型、简要 pitfalls）；`llms-full.txt` 含完整 ❌/✅ 样例与清洗后的英文指南。源在 `docs/shared/`；产物 gitignored，由 `docs:sync` / `docs:build` / `prepublishOnly` 生成。

### Changed

- **LayerView 关闭通道** — 内部关闭事件由 `update:visible` 改为 `close(payload)`。容器 v-model 仍由 `bindContainerModel` 翻译，公开 API 不变。

### Fixed

- **`createLayerApp` 挂载失败** — 清理残留 DOM 后改为重新抛出原错误，调用方能感知失败（不再只 warn、看起来像无事发生）。

### Notes

- Install: `pnpm add vue-layerx@1.3.0` or `vue-layerx@latest`
- 无公开 API breaking（`confirming` 为新增只读属性；已注册的字符串名解析为组件，未注册的仍是标签；LayerView 的 `close` 为内部通道）

## [1.2.10] - 2026-12-09

### Fixed

- **配置 props 内嵌套 `Ref` 被误当成 live 绑定** — `reactive(store)` 对 fragment 深代理时会 unwrap props 里的 `Ref`，使 `open` / `use` / `create` / `define` 传入的字段级 `Ref` 意外变成响应式。现对 `store.open` 与 store keyed getter 返回值 `markRaw`，嵌套 `Ref` 原样透传、改 `.value` 不触发 props 更新（与 ADR 0003：字段级 Ref 不是 live 配置 API 一致）；Vue 2/3 集成测试覆盖。

### Notes

- Install: `pnpm add vue-layerx@1.2.10` or `vue-layerx@latest`
- 无公开 API breaking

## [1.2.9] - 2026-12-08

### Fixed

- **换内容 / 关开 remount 后陈旧 ref 与 closeOn** — 容器与内容各自用代际（generation）跟踪：旧实例卸载时的 `ref(null)` 不再清空仍存活的 `dialog.container` / `dialog.content`；过期代际上的 `closeOn` / 容器 model 关层也会被忽略，避免误关新打开的层。内容 remount 时容器代际可独立保留，容器 model 仍能正常关层。

### Added

- **Vue 3.6 Vapor 互通验证** — 新增 `tests-vue3vapor` 工作区（content / container / interop），`test:integration:all` 与 CI 纳入 Vapor 门禁；文档与 README 标注支持并链到 roadmap。

### Changed

- **内部结构精简**（无公开 API 变更）— 引入 `layer-node-life`（`ON_LIFE_CLAIM`：Vue 3 `onVnodeBeforeMount` / Vue 2 `hook:created`）；`createLayerStore` 收敛为 keyed `withLayerStore`；`mergeNode` / `mergeCloseOn` / `toFragment` / `bindLayer` 折叠与代际 props 挂钩一并理顺。
- **CI / 发版脚本** — Codecov 增加 `vue3vapor` JUnit；`tag.yml` 从历史定位最近 `release:` commit，未正式发版的 tag 可在 amend 后更新。

### Notes

- Install: `pnpm add vue-layerx@1.2.9` or `vue-layerx@latest`
- 无公开 API breaking；`ON_LIFE_CLAIM` 与代际逻辑均为内部实现
- ADR：新增 0014（插件与全局控制提案）、0015（只读 `confirming` getter）

## [1.2.8] - 2026-12-03

### Changed

- **内部结构精简**（无公开 API 变更）— 合并超薄模块：`config/bind.ts`、`compat/polyfill.ts`；`stripFragment` 收敛为 `omitRefs`；`layer-template-to` 去掉 Proxy，改用 Symbol；删除未使用的 `LayerTemplateEntry`。
- **构建工具迁移 tsup → tsdown** — 产物入口与 ESM / CJS 双格式、类型声明文件路径不变，`package.json` 的 `exports` 无需改动。
- **文档站重构** — 指南按「入门 / 用法 / 参考 / 其它」重新分组，新增英文站点；示例与 API 页通过 `docs/shared` 同步生成中英文内容。
- **CI** — 构建环境升至 Node 22（tsdown 原生加载 TS 配置）；Codecov 上传 JUnit 测试结果。

### Fixed

- **Vue 3 DevTools 复用宿主应用记录** — 层应用桥接宿主 `appContext` 时，仍继承宿主插件字段（如 vue-i18n 注入的属性），但隐藏 `__VUE_DEVTOOLS*` 字段，使层应用在 Vue DevTools 中作为独立应用注册。

### Notes

- Install: `pnpm add vue-layerx@1.2.8` or `vue-layerx@latest`
- 无公开 API breaking
- 构建工具由 tsup 迁移到 tsdown；ESM / CJS / 类型声明产物路径与导出名不变

## [1.2.7] - 2026-11-26

### Added

- **`defineLayer` 重复调用 dev warn** — 同一 content `setup` 内多次 `defineLayer` 时提示 latter wins（挂在 LayerView bridge；换内容各调一次不告警）。
- **`LayerConfigFragmentAdapted`** — adapter 入出契约类型（要求有可渲染的 `container.component`）；公开导出。

### Fixed

- **Vue 2 `LayerTemplate` 晚挂载不刷新** — 弹层已打开后再挂/卸 caller `LayerTemplate` 时，footer 等插槽不更新。`layer-store` 对 template slots 改用 compat `set`/`del`，并预声明 `container`/`content`，以适配 Vue 2.7 无法追踪属性增删的限制。
- **`createLayerApp` 挂载失败残留 DOM** — `createPlatformRoot` / `mount` 抛错时清理已插入 `document.body` 的节点并 warn，不再留下孤儿元素。
- **adapter 去掉 `container.component` 时崩溃** — bind / render 跳过；visible 时 warn；不再因缺失容器炸渲染。
- **`closeOn` 空事件名** — 空字符串事件静默忽略，同配置里其它合法项仍生效（不再 warn）。

### Changed

- **`LayerAdapter`** — 入出类型收紧为 `LayerConfigFragmentAdapted`（须保留可渲染 `container.component`；换成 `LayerNoContainer` 可以）。

### Notes

- Install: `pnpm add vue-layerx@1.2.7` or `vue-layerx@latest`
- TypeScript：`LayerAdapter` 出参须保留可渲染的 `container.component`（或换成 `LayerNoContainer`）；去掉组件会导致类型不通过，运行时也会跳过渲染并 warn。

## [1.2.6] - 2026-11-25

### Fixed

- **换内容 / 再打开时 `defineLayer` 容器配置残留** — `open({ component })` 在 visible 下换内容，或关闭后再打开无 `defineLayer` 的内容时，上一内容的 title/width 等不再留在容器上。`use` / `define` 各只留一份活跃记录；旧内容后卸载时，若活跃 id 已不是自己就不动新记录，否则清空。容器插槽 key 跟 setup 代际 id（`${id}:slot:${name}`），与 content 的 `contentId` 分离。
- **`bindCloseOn` / `bindContainerModel`** — 修复用户侧同名监听器同步抛错时弹层不再关闭的问题；现仍按 `closeOn` / model 规则关层（`try/finally`），错误继续冒泡。

### Changed

- **`contentId` 与 `openId`** — `contentId` 是 content vnode `key`；`openId` 是每次 `visible` false→true 的打开计数。二者不同；LayerView 目前把 `openId` 当作 `contentId` 传入 render。关掉再开会换 content 实例；已打开换 `content.component` 靠组件身份 remount。容器插槽 `LayerSlotFragment` key 改为 setup 代际 id，不再跟 `contentId`。
- **Release workflow** — `tag.yml` 只打 git tag；GitHub Release（含 notes）改到手动 `publish.yml`，与 npm 发布同一次完成，并按 tag commit 校验/发布。
- **Vue 2.7 对外表述** — 文档将 Vue 2.7 定位为正式运行时目标（同包同 API、CI 关键路径门禁）；EOL 维护年限说明移至兼容页「维护策略」。首页 / 简介 / 测试页 / `TESTING.md` / README 同步调整。

### Added

- **`tests-vue2` 关键路径** — 增补 `confirm`、`closeOn`、响应式配置集成用例，支撑「公开 API 关键路径可放心使用」的表述。

### Notes

- Install: `pnpm add vue-layerx@1.2.6` or `vue-layerx@latest`
- 轻微行为差异（影响面很小）：配置了 `closeOn`（或容器 model 关层），并对同一事件挂了用户监听器，且此前依赖该监听器**同步抛错**来阻止关层时——1.2.6 起关层不再被该抛错打断（错误仍会冒泡）。其它用法不受影响。

## [1.2.5] - 2026-11-19

### Fixed

- **Vue 2 `LayerTemplate` 多根节点** — Vue 2 无 Fragment 时，多个子节点（如 footer 两个按钮）会自动包一层 `display: contents` 的 `<layer-fragment>`，布局不受影响；Vue 3 行为不变。
- **同级容器插槽与内容 `openId` key 冲突** — 内容与容器具名插槽同级渲染时曾共用数字 `openId` 作 key；slot 根节点改为 `slot:${name}:${openId}`。
- **持久容器二次打开后 footer DOM 事件失效** — 上述 key 冲突导致 Vue 2 在持久（v-show）容器下错误复用兄弟节点，footer 等插槽上的点击等 DOM 事件在第二次打开后丢失。
- **再次打开时误报 duplicate template** — `openId` 递增前清空上一轮 `define:template`，避免 Vue 2「先挂新再卸旧」顺序下误报重复注册。

### Changed

- **README** — 中英补充 Vue 2 `LayerTemplate` 多根节点兼容说明。

### Notes

- Install: `pnpm add vue-layerx@1.2.5` or `vue-layerx@latest`
- 无公开 API breaking

## [1.2.4] - 2026-11-18

### Added

- **`LayerHook`** — `createLayer` 返回值类型；可显式标注 `export const useDialog: LayerHook<PropsOf<typeof ElDialog>> = createLayer(ElDialog)`。公开导出；runtime 行为不变。

### Changed

- **LayerApp DevTools name** — 每个 portal 使用自增名（`LayerApp1`、`LayerApp2`…），避免多个层在 Vue DevTools 里同名难辨。
- **README** — 中英首页与 API 补全（含 TOC、`closeOn.when`、`LayerNoContainer` 等）；新增 [CONTRIBUTING](./CONTRIBUTING.md) / [CONTRIBUTING.en.md](./CONTRIBUTING.en.md)。
- **Release** — tag 推送时用 GitHub Actions 生成 release notes。

### Notes

- Install: `pnpm add vue-layerx@1.2.4` or `vue-layerx@latest`
- 无公开 API breaking

## [1.2.3] - 2026-11-02

### Fixed

- **修复持久容器关闭后再打开时，层内具名插槽不重新挂载** — 容器关闭后仍保持挂载时，`LayerTemplate`（`to` 为 `defineLayer()`）和 `defineLayer({ slots })` 会沿用上一次的实例。再次打开现在会重新挂载。已经打开时再调 `open()` 不重挂；调用方挂在 layer 实例上的 `LayerTemplate` 仍保持原实例。Vue 2.7 与 Vue 3 行为一致。

### Added

- **Vue 2 demo** — Element UI 示例增加「`$attrs` 透传」：外壳只声明 `visible` / `title`，未声明的 `width`、`customClass` 经 `$attrs` 转到内部 `el-dialog`。

### Notes

- Install: `pnpm add vue-layerx@1.2.3` or `vue-layerx@latest`
- 无公开 API breaking

## [1.2.2] - 2026-10-26

### Fixed

- **Vue 2.7 `$attrs`** — 容器 / 内容上的普通字段改为写入 vnode `data.attrs`，不再写入 `data.props`。已声明的 prop 仍由 Vue 2 运行时抽成 props；未声明的字段进入 `$attrs`，外壳组件可以用 `v-bind="$attrs"` 转给内部 Dialog。`class` / `style` 与 `onXxx`（`$listeners`）不变。Vue 3 行为不变。

### Notes

- Install: `pnpm add vue-layerx@1.2.2` or `vue-layerx@latest`
- 无公开 API breaking

## [1.2.1] - 2026-08-13

### Changed

- **`"sideEffects": false`** — mark the package as side-effect free so bundlers can tree-shake unused named exports
- **README** — 居中标题与徽章（npm / downloads / CI / coverage / bundlejs / Vue / license）；文档 / Playground 与 Ask Zread / DeepWiki 分行
- **CI** — 合并 unit + 集成覆盖率并上传 [Codecov](https://codecov.io/gh/xuyimingwork/vue-layerx)；不设 100% threshold 卡关

### Notes

- Install: `pnpm add vue-layerx@1.2.1` or `vue-layerx@latest`
- 无公开 API breaking

## [1.2.0] - 2026-08-05

### Added

- **`LayerInstance.$open` / `$confirm`** — content-props sugar：`$open(props)` ≡ `open({ props })`，`$confirm(props)` ≡ `confirm({ props })`；无参分别等同无参 `open` / `confirm`。不接受完整 `LayerConfigContent`（container / slots / closeOn 仍走 `open` / `confirm`）。见 [ADR 0011](./docs/adr/0011-dollar-open-content-props-sugar.md)
- **Content / Container props 类型推导** — `createLayer(Container)` / `useX(Content)` 推导 props，收紧 `$open` / `$confirm` / `open.props` / `container.props`；公开导出 `PropsOf`、`LayerPropsInput`（`Simplify` / `LooseProps` / `LayerConfig*Of` 仅内部）。`createLayer` 组件参数用内部 `AnyComponent` 约束，避免同包 `.d.ts` 下 Vue 2/3 `Component` 互不兼容。slots / `closeOn`↔emits 本版不收窄。见 [ADR 0012](./docs/adr/0012-typed-content-container-props.md)
- **`LayerConfigUse`** — `useLayer` 第二参类型（无顶层 `component`）；公开导出

### Changed

- **`createLayer` / `useLayer` 第二参不再接受同侧顶层 `component`**（仅类型）：容器 / 内容组件由首参绑定；未绑 Content 时在 `open` / `confirm` 写 `component`。`use` 的 `container.component`、`create` 的 `content.component`、以及 `open` / `confirm` / `clone` 顶层 `component` 不变。迁移：`useLayer(undefined, { component: A })` → `useLayer(A)`。

### Notes

- Install: `pnpm add vue-layerx@1.2.0` or `vue-layerx@latest`
- Runtime compatible with 1.1.x; TypeScript callers using top-level `component` on create/use config need the migration above

## [1.1.0] - 2026-07-29

### Added

- **Vue 2.7 同包适配**（[ADR 0008](./docs/adr/0008-vue-2-7-adaptation.md)）：`compat/vue2` + `compat/vue3`；公开 API 同名全做
- **`tests-vue2`**：独立 workspace 包，dist 门禁 + 关键路径；coverage 可走 src-alias 与 unit/vue3 合并
- 文档：[Vue 2.7 兼容说明](./docs/guide/start/vue2.md)；首页 / README 标注双端同包
- **`demos-vue3` / `demos-vue2`**：可运行示例（含源码展开）；站点路径 `/demos/vue3/`、`/demos/vue2/`

### Changed

- **peer `vue`** — `^3.3.0` → `^2.7.0 || ^3.3.0`
- 默认容器 `model`：Vue 3 为 `modelValue`；Vue 2.7 为 `value`（→ `input`）；其它名仍 `update:${model}`
- Vue 2.7 **不做 Teleport**：打开后换 `container.component` 会自然 remount content（相对 Vue 3 park）

### Fixed

- **Vue 2 具名插槽** — `toPlatformSlots` 为 slot 函数设置 `proxy: true`，使 Element UI 等 `v-if="$slots.footer"` 能看到 footer

### Notes

- Install: `pnpm add vue-layerx@1.1.0` or `vue-layerx@latest`
- Vue 2 支持为 best-effort（无 SLA）
- 无公开 API breaking（相对 1.0.x；Vue 2 为新增支持面）

## [1.0.2] - 2026-07-28

### Changed

- **peer `vue`** — `^3.5.0` → `^3.3.0`（API 地板：官方 `toValue` / `MaybeRefOrGetter`）
- **`LayerNoContainer`** — 不再拍平为 `h(content)`；与普通容器同构 Teleport + default 锚点，并将 `container.props` 投影到 content。`defineLayer` / adapter 事后换成 NoContainer 时可 park content、避免 remount。见 [ADR 0001](./docs/adr/0001-legacy-monolith-progressive-adoption.md)

### Notes

- Install: `pnpm add vue-layerx@1.0.2` or `vue-layerx@latest`
- 无公开 API breaking

## [1.0.1] - 2026-07-23

### Fixed

- **Vue DevTools** — layer portals mount with `createApp` so `LayerApp` / `LayerView` show up in DevTools (previously `render()` + borrowed context stayed invisible). Closes [#1](https://github.com/xuyimingwork/vue-layerx/issues/1).

### Changed

- **Host bridge** — `useBridgeHost` keeps LayerApp context in sync with `bindHost`; `useHostViewKey` remounts `LayerView` only while visible when the baked host is stale (late `bindHost` takes effect on the next open).

### Notes

- Install: `pnpm add vue-layerx@1.0.1` or `vue-layerx@latest`
- 无公开 API breaking

## [1.0.0] - 2026-07-22

First **stable 1.0**. 公开 API 以当前定稿为准（含 `LayerInstance.visible` / `content` / `container` 只读 getter 等）；此后遵循 SemVer，breaking 将走新 major。

**关于 1.0.0-beta.x：** beta 阶段把 `beta.1` … `beta.5` 当作小版本试验通道使用——能力打磨、命名与读法调整、bug 修复都直接发下一档 beta，**没有**按「beta 内也冻结公开 API / 严格 SemVer」约束。各档 Notes 里的 Breaking 仅方便对照迁移，不代表稳定版承诺。从任意 beta 升到 **1.0.0**，请以本文档与当前文档站为准，勿假设相邻 beta 可无感替换。

### Added

- **`LayerTemplate` 动态注册** — 挂载注册 / 卸载注销；`to` / `name` / `container` 变化时 dispose 旧键并按新目标重新 `template()`（与卸掉再挂等价；非主推用法）。见 [指南](./docs/guide/basics/usage.md) / [API](./docs/guide/reference/api.md#layertemplate)

### Fixed

- **Mid-open content swap** — `open({ component })` while visible no longer keeps the previous content's `define` / `define:template` slots (e.g. leftover footer)
- **Caller `LayerTemplate` unmount** — unregister `use:template` on dispose so creator slots are no longer masked after `v-if` teardown
- **Close while parked** — clearing content parking when `visible` becomes false so Teleport does not leave content under `layer-content-parking`

### Notes

- Install: `pnpm add vue-layerx` or `vue-layerx@1.0.0`（`latest`）
- 相对 **1.0.0-beta.5**：无公开 API breaking（本版为生命周期 fix + 上述小增强）
- 相对 **更早 beta**：请通读 beta.2–beta.5 的 Notes（如 `confirm`、`exists`、`visible` 读法、`content` / `container` 命名等），一次性对齐到 1.0.0

## [1.0.0-beta.5] - 2026-07-22

### Fixed

- **`LayerTemplate` + `defineLayer` container slots** — 关闭后再打开时 footer 等 creator slot 丢失。再次打开时 `define` 重置为 `computed(() => ({}))`（避免替换 readonly computed 告警），`define:template` 重置为新的 plain `{}` 供 `LayerTemplate` 重新注册。

### Changed

- **`LayerInstance.visible` / `content` / `container`** — 只读 getter（非 `ComputedRef`）；`contentRef` / `containerRef` 更名为 `content` / `container`。直接 `dialog.visible`，观测用 `watch(() => dialog.visible)`。见 [ADR 0006](./docs/adr/0006-instance-state-as-getters.md)

### Notes

- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.0.0-beta.5`
- Breaking vs **1.0.0-beta.4**: `visible` / `content` / `container` 不再是 `ComputedRef`（去掉 `.value`）；`contentRef` / `containerRef` 改名

## [1.0.0-beta.4] - 2026-07-21

### Changed

- **`LayerInstance.visible`** — now `ComputedRef<boolean>` (was plain boolean getter); use `dialog.visible.value`
- **Public type exports slimmed** — package no longer exports pipeline types (`LayerBound` / `LayerBoundNode`, canonical `CloseOn*` / node types, `CloseOnEntryRaw` / `CloseOnPolicyObjectRaw`, etc.). Keep: config flats, `LayerConfigFragment` / `LayerAdapter`, instance/define, `CloseOnRaw`, confirm types

### Notes

- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.0.0-beta.4`
- Breaking vs **1.0.0-beta.3**: `visible` access requires `.value`; removed non-user-facing type exports

## [1.0.0-beta.3] - 2026-07-21

### Fixed

- Container slot unmount / remount: keep content mounted when the container slot tears down; render content again when the slot is not mounted

### Changed

- Docs site redesign and guide improvements
- Publish workflow cleanup (Trusted Publisher path; drop unused Playwright / custom actions)

### Notes

- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.0.0-beta.3`

## [1.0.0-beta.2] - 2026-07-20

### Added

- **`LayerInstance.confirm(config?)`** — returns `Promise<LayerConfirmResult>`; settles on close via `closeOn.confirmed` / `close({ confirmed })` / container / unmount. Rejects with **`LayerConfirmError`** (`code: 'close' | 'busy'`, optional `result`). Mutual exclusion: confirming blocks public `open` (warn); busy if already open/confirming.
- **`LayerInstance.close(options?)`** — optional `{ confirmed?, args? }` while confirming (defaults `source: 'instance'`).
- Types: `LayerConfirmResult`, `LayerConfirmSource`, `LayerCloseOptions`; export `LayerConfirmError`.

### Changed

- **`closeOn.confirmed`** — bind now reads it (no longer reserved); array sugar still defaults `confirmed: false` (reject path for `confirm()`).
- Close path: bind → `emit('update:visible', false, payload)` → layer-app forwards instance internal `close` (single place for `visible=false` + confirm settle).
- **`closeOn`** — Canonical is `Record<event, { when, confirmed }>`; Raw supports array / Record sugar (`true` / `false` / `when`); cross-tier **per-event patch** (not whole-table replace); `when: 'none'` / `false` removes that event; `when` functions close only when `=== true`
- **Config domain types (Raw / Canonical / Bound)** — split into `types/config-raw.ts`, `types/config.ts`, `types/bound.ts`; see [深入配置体系](./docs/guide/extra/layer-config-system.md)
- **`CloseOnConfig` → `CloseOnRaw` / `CloseOn`**; **`LayerNormalized` / `LayerNodeNormalized` → `LayerBound` / `LayerBoundNode`**
- **`LayerPropsRaw`** accepts `props.ref` as `Ref` or callback; Canonical `LayerProps.ref` is callback-only after `toFragment*` / `normalizeNode*`
- **`normalizeNode*`** copies Raw → Canonical (no in-place mutation of user config)
- **`LayerDefine.exists`** — replaces `inLayer` / `outsideLayer`; content asks whether the define's layer context exists (`true` = direct layer content)
- **`LayerTemplate` `#default`** — creator path now flat-forwards target slot scoped props (same as caller); removed `LayerTemplateScope` (`inLayer` / `outsideLayer` / `slotProps` wrapper); host branching uses `layer.exists`

### Notes

- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.0.0-beta.2`
- Breaking vs **1.0.0-beta.1**: `inLayer` / `outsideLayer` / `LayerTemplateScope` removed (`exists`); config type renames (`CloseOnRaw` / Bound); `closeOn` merge semantics

## [1.0.0-beta.1] - 2026-07-15

First **1.0 beta**. Public API is **locked** for the 1.0 line; remaining beta → stable work is soak / docs / bugfix. Breaking changes after this tag require a new major.

### Added

- **`LayerNoContainer`** — public marker container; `createLayerViewVNode` flattens to `h(content)` with content props overriding container props (monolith / shared `useLayer` via adapter; see ADR 0001)
- **Reactive config sources** (`MaybeRefOrGetter`) on `createLayer`, `defineLayer`, `useLayer`, and `clone` — getters / refs / computed stay live; plain objects remain snapshots
- **SSR compatibility** — safe to import and initialize in SSR apps; layer portals mount on the client (`open()` / `bindHost()` should run after mount or on user interaction)
- **Visible container swap** — while open, changing `container.component` (via `use` / `open` / adapter) keeps content instance state (see ADR 0002)

### Changed

- **Config type rename** — node: `LayerConfigNodeContainer` / `LayerConfigNodeContent`; public flat: `LayerConfigContainer` (was `LayerConfigStatic`) / `LayerConfigContent` (was `LayerConfigInstance`); store create tier: `LayerConfigFragmentCreate` (was `LayerCreateBucket`); helpers `toFragmentFromContainer` / `toFragmentFromContent`
- **`adapter` lives on instance store `create` bucket** (`LayerConfigFragmentCreate`); LayerView reads it after merge (no longer passed via `createLayerApp` / `LayerView` props)
- **`LayerView`**: setup-time `computed` pipeline `merged → adapted → bound`; render only calls `createLayerViewVNode`
- **`store.create` / `store.use` are `ComputedRef`** (read-only user/factory config); assignments remain on `open` / `use:template` / `refs` only
- **`open(config?)` stays plain snapshot** (not MaybeRefOrGetter); empty `open()` uses live `use` / lower tiers
- **`clone`**: parent `use` stays live-folded; clone config may be a live source; still strips parent `use` `props.ref`

### Notes

- **API freeze** — treat exported APIs / types as 1.0-stable; unknown config keys remain non-contract (ADR 0004: whitelist only; extension channel TBD)
- Install beta: `pnpm add vue-layerx@beta` or `vue-layerx@1.0.0-beta.1`
- Breaking vs **0.1.0**: type renames above; prefer migrating types before locking dependents on beta

## [0.1.0] - 2026-06-27

First usable public release. **Not API-frozen** — pre-1.0; minor 0.x releases may still include breaking changes.

### Added

- **`LayerInstance.open` / `close` / `visible`** — lifecycle API (replaces 0.0.1 `show` / `hide`)
- **`LayerInstance.contentRef` / `containerRef`** — `computed`; non-null only while `visible=true`; imperative access to content / container component instances
- **`LayerInstance.bindHost()`** — bind portal inject context to current setup host (`useLayer` auto-calls in setup; module singletons call manually under App / ConfigProvider)
- **`LayerInstance.clone(config?)`** — independent instance; folds parent `use` + config; does not inherit parent `use` `props.ref`
- **`LayerTemplate`** — `:to` required (`LayerDefine` or `LayerInstance`); `container` prop for remote container slots; `visible-outside` for page-local rendering
- **`defineLayer()`** — returns `LayerDefine` (`exists`); registers only inside layer content
- **`createLayer(Container, { adapter?, ... })`** — factory defaults + optional `LayerAdapter`
- **`closeOn`** on content — bind merges user `onXxx` then `close()`
- **`model`** on container — default `modelValue`; `bindContainerModel` merges user `onUpdate:${model}` then closes layer when false
- **`props.ref`** — chained across merge tiers (except clone parent `use` strip); string ref unsupported
- VitePress docs, playground, integration tests

### Changed (breaking vs 0.0.1)

- Remove **`LayerBind`** — use `LayerTemplate :to="instance"`
- Remove **`LayerMerged`** — `LayerAdapter` is `(fragment: LayerConfigFragment) => LayerConfigFragment`
- **`show` / `hide`** → **`open` / `close`**
- **`hideOn`** → **`closeOn`** (on content node)
- Config field **`layer`** → **`container`**
- **`createLayer`**: container props at top-level `props`; `adapter` in second-arg object (no third argument)
- **`LayerTemplate`**: no implicit creator path; `:to` required
- Merge pipeline: `merge → adapter → mergeFragment(refs, adapted) → bind → render`
- **`open()`** while visible updates props only; **close then open** remounts content
- **`clone()`** folds into child **`use`** tier (no separate clone store bucket)

### Fixed

- **`bindContainerModel`**: user-provided `onUpdate:${model}` is invoked before layer `close()` (same pattern as `closeOn`)

### Notes

- **SSR is not supported** (added in 1.0.0-beta.1)
- **0.0.1 was a placeholder** on npm; treat this as the first installable version
- Migration: replace `show`/`hide` with `open`/`close`; replace `LayerBind` with `LayerTemplate :to`; move `adapter` into `createLayer` config object

## [0.0.1] - 2026-06-17

### Added

- Initial npm placeholder release
- Early `createLayer` / `defineLayer` / `LayerTemplate` / `LayerBind` API (superseded by 0.1.0)

### Notes

- Placeholder only; use **0.1.0+** for real usage

[Unreleased]: https://github.com/xuyimingwork/vue-layerx/compare/v1.4.1...HEAD
[1.4.1]: https://github.com/xuyimingwork/vue-layerx/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/xuyimingwork/vue-layerx/compare/v1.3.3...v1.4.0
[1.4.0-beta.2]: https://github.com/xuyimingwork/vue-layerx/compare/v1.4.0-beta.1...v1.4.0-beta.2
[1.4.0-beta.1]: https://github.com/xuyimingwork/vue-layerx/compare/v1.3.3...v1.4.0-beta.1
[1.3.3]: https://github.com/xuyimingwork/vue-layerx/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/xuyimingwork/vue-layerx/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/xuyimingwork/vue-layerx/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.10...v1.3.0
[1.2.10]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.9...v1.2.10
[1.2.9]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.8...v1.2.9
[1.2.8]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.7...v1.2.8
[1.2.7]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.6...v1.2.7
[1.2.6]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.5...v1.2.6
[1.2.5]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.4...v1.2.5
[1.2.4]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.3...v1.2.4
[1.2.3]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/xuyimingwork/vue-layerx/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/xuyimingwork/vue-layerx/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.0-beta.5...v1.0.0
[1.0.0-beta.5]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.0-beta.4...v1.0.0-beta.5
[1.0.0-beta.4]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.0-beta.3...v1.0.0-beta.4
[1.0.0-beta.3]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.0-beta.2...v1.0.0-beta.3
[1.0.0-beta.2]: https://github.com/xuyimingwork/vue-layerx/compare/v1.0.0-beta.1...v1.0.0-beta.2
[1.0.0-beta.1]: https://github.com/xuyimingwork/vue-layerx/compare/v0.1.0...v1.0.0-beta.1
[0.1.0]: https://github.com/xuyimingwork/vue-layerx/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/xuyimingwork/vue-layerx/releases/tag/v0.0.1
