# ADR 0017：拆开 compat 的三类职责

- **状态**：Accepted（已实现）
- **日期**：2026-12-23
- **关联**：[ADR 0008](./0008-vue-2-7-adaptation.md)（Vue 2.7 适配；D0.12 源码组织、D0.19 导入安全、D0.21 Host 窄接口）；[ADR 0016](./0016-content-root-props-and-slots.md)（内容根 slot 标记）；[ADR 0018](./0018-render-strategy-directories.md)（渲染策略按树形命名）；[ADR 0019](./0019-flat-render-and-layer-vnode.md)（扁平策略文件与 vnode 工厂）；目录约定见 [CONTRIBUTING](../../CONTRIBUTING.md)

> 下文是 0017 落地时的目录。渲染策略现行落点见 [ADR 0019](./0019-flat-render-and-layer-vnode.md)：`runtime/render/nested.ts` 与 `runtime/render/teleport.ts`。

---

## 背景

ADR 0008 把所有 Vue 2.7 / 3 分叉收进 `compat/vue2` + `compat/vue3`，由 `compat/index` 用 `isVue2` 选一次导出。这个组织方式让业务层不必散落版本判断，公开 API 也保持同名同形。

落地之后，`compat/` 实际混了三类变化原因不同的代码：

| 职责 | 例子 | 变化原因 |
|------|------|----------|
| API / 实例形状抹平 | `h`、`useAttrs`、`toValue`、`set`/`del`、`DEFAULT_CONTAINER_MODEL`、`ON_LIFE_CLAIM` | 两端 API 形状不同，要对上提供同一签名 |
| 宿主桥接 | `createPlatformRoot`、`getHostComponents` | 如何接到 host 的 app / parent / 组件表 |
| 渲染策略 | `useLayerViewRender` | Vue 3 用 Teleport + parking；Vue 2 用嵌套树（D0.2 / D0.4） |

第三类是有意的产品分叉，不是临时补丁。继续放在 `compat` 里，读者会以为 Vue 2 哪天有了 Teleport 就能合并；按 D0.2，这条路不会走。

本篇只修订**内部目录与命名**，不重开 0008 已决的行为：无 Teleport 的 Vue 2 路径、双端行为差、D0.19 导入安全、同包同 API 都保持不变。

---

## 决策

按变化原因分成三层，仍用 `vue2/`、`vue3/` 子目录隔离实现。不改成 `.vue2.ts` 扁平文件，不新增顶层 `platform/` / `adapters/` / `renderers/`。

```text
src/
  compat/                         # 薄适配：API / 实例形状 / 框架语义
    vue2/vnode.ts                 # 原 platform.ts
    vue3/vnode.ts
    vue2/setup-instance.ts
    vue3/setup-instance.ts
    vue2/polyfill.ts              # toValue polyfill、Vue.set / Vue.delete
    vue3/polyfill.ts              # 官方 toValue、赋值 / delete
  runtime/
    host/                         # 宿主桥接
      vue2/create-host-root.ts    # 原 createPlatformRoot
      vue3/create-host-root.ts
      vue2/host-components.ts     # getHostComponents
      vue3/host-components.ts
    render/                       # 有意的渲染策略
      vue2/use-layer-view-render.ts
      vue3/use-layer-view-render.ts
```

边界：

- 进 `compat`：同一函数签名，两端语义等价或近似等价；不感知 `LayerBound`、`LayerNoContainer`、内容根标记。
- 进 `runtime/host`：创建独立根、继承 host 上下文、读取 host 组件表。`createLayerApp` 仍是与版本无关的编排，只调用 `HostRootHandle`。
- 进 `runtime/render`：树形、Teleport、parking、`LayerNoContainer` 投影。`LayerView` 只调用统一的 `useLayerViewRender`。
- `getSetupInstance` / `hasSetupContext` 留在 `compat`：它们是实例访问形状适配。
- `config` 继续只从 `compat` 取 `DEFAULT_CONTAINER_MODEL` / `toModelUpdateProp`，不引用 `runtime`。
- 版本选择仍在各层 `index` 加载时绑定一次。`config` / `api` / 普通 runtime 业务文件不写 `isVue2`。
- D0.19 仍然有效：Vue 3-only 符号只在对应实现文件里用 `import * as Vue from 'vue'` 取值。现在这些文件分布在 `compat/vue3`、`runtime/host/vue3`、`runtime/render/teleport.ts`。

命名对照（内部 API，非公开导出）：

| 旧名 | 新名 |
|------|------|
| `compat/**/platform.ts` | `compat/**/vnode.ts` |
| `createPlatformRoot` | `createHostRoot` |
| `PlatformRootHandle` | `HostRootHandle` |
| `create-platform-root.ts` | `create-host-root.ts` |

保持不变：`useLayerViewRender`、`getHostComponents`、`getSetupInstance`、`normalizeComponentRoot`、`CompatH`。`isVue2` 留在 `compat/index` 做一次选择。`toValue` / `set` / `del` 分端：Vue 3 用官方 `toValue`，Vue 2.7 用库内 polyfill 与 `Vue.set` / `Vue.delete`。Vue 2 内部的 `toPlatformVNodeData` / `toPlatformSlots` 也不改名：这里的 Platform 指 Vue 2 `h()` data 形态。

---

## 依赖方向

```text
types → shared → compat → config → runtime → api
                      ↘ runtime/host
                      ↘ runtime/render
```

- `compat` 只依赖 `types` 与 `shared`。
- `runtime/render` 可依赖 `compat`、`shared`、`types`。渲染实现从对应版本的 `compat/vue2|vue3/vnode` 取 `h`，避免 Vue 2 单测在 Vue 3 运行时误拿到 Vue 3 的 `h`。
- `runtime/host` 可依赖 `compat`（含 `getSetupInstance`）与 `types`。
- `runtime/layer-view.ts` 不知道 Teleport 是否存在。
- `create-layer-app.ts` 不碰 `appContext` / `parent`。

---

## 明确不做

- 不为 Vue 2 模拟 Teleport，也不把两套渲染树合成一个 `if (isVue2)` 巨函数。
- 不上 strategy registry、条件导出或按版本拆包。
- 不改公开 API，不改 0008 已写明的用户可见行为差。

---

## 后果

- `compat` 回到薄适配层；宿主挂载和渲染树各有名字。
- 后人改 Teleport / 挂载点 / host 继承时，不必再进 `compat` 找渲染策略。
- 0008 的 D0.12 仍解释“为何分端、为何聚合层选一次”；**当前目录落点以本篇为准**。
