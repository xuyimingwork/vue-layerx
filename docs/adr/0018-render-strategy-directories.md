# ADR 0018：渲染策略目录按树形命名

- **状态**：Accepted（已实现）
- **日期**：2026-12-23
- **关联**：[ADR 0017](./0017-compat-host-render-layers.md)（compat / host / render 分层）；[ADR 0008](./0008-vue-2-7-adaptation.md) D0.2 / D0.4 / D0.19；[ADR 0019](./0019-flat-render-and-layer-vnode.md)（扁平策略文件与 vnode 工厂）；目录约定见 [CONTRIBUTING](../../CONTRIBUTING.md)

> 下文是 0018 落地时的目录。现行落点见 [ADR 0019](./0019-flat-render-and-layer-vnode.md)：`runtime/render/nested.ts` 与 `runtime/render/teleport.ts`；bound node vnode 在 `runtime/layer-vnode.ts`。

---

## 背景

ADR 0017 把渲染树从 `compat` 拆到 `runtime/render`，并写明这是有意的产品分叉：Vue 3 用 Teleport + parking，Vue 2 用嵌套树。子目录仍沿用 `vue2/`、`vue3/`。

这个名字记录的是「谁在跑这套实现」。读者打开 `render/` 先看到版本，叶子注释才在讲树形。`h` 也被钉在 `compat/vue2|vue3/vnode`，因为根目录单测在 Vue 3 运行时直接执行嵌套树实现，并按 Vue 2 vnode data 断言。

`h` 的形状属于 `compat`。树形属于 `render`。版本只负责在 `index` 里选一次策略。

---

## 决策

`runtime/render` 子目录按策略命名。`compat` 与 `runtime/host` 继续用 `vue2/`、`vue3/`。

```text
src/runtime/render/
  nested/use-layer-view-render.ts     # 嵌套树：container default 持有 content
  teleport/use-layer-view-render.ts   # Teleport + parking
  index.ts                            # isVue2 ? nested : teleport
```

边界：

- 两套策略都从 `@/compat` 取 `h`、`resolveDynamicComponent`；Teleport 侧的 `toValue` 同样走聚合导出。
- `h` 的 Vue 2 data 转换留在 `compat/vue2/vnode`，由对应 vnode 单测覆盖。
- 嵌套树在 Vue 3 根单测里断言树拓扑：`type`、default slot、投影后的 props、`key`。
- Vue 2.7 字符串组件名仍由 `*.vue2.test.ts` 覆盖。
- Teleport 仍用 `import * as Vue from 'vue'` 取 `Teleport`（D0.19）。
- 选择键仍是 Vue 大版本。D0.2 / D0.4 的行为差不变。

---

## 明确不做

- 不改 `compat`、`runtime/host` 的版本目录。
- 不上 strategy registry，也不允许运行时切换树形。
- 不改公开 API，不改 0008 已写明的用户可见行为差。

---

## 后果

- `runtime/render` 的目录名与 ADR 0017 的职责定义落在同一层。
- 策略文件不再绑定某一端的 `h` 实现。
- 0017 的分层仍然有效；策略按树形命名仍然有效。**扁平文件落点以 ADR 0019 为准**。
