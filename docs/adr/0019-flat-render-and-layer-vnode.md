# ADR 0019：扁平渲染策略，并把 bound node 收成 vnode 工厂

- **状态**：Accepted（已实现）
- **日期**：2026-12-23
- **关联**：[ADR 0018](./0018-render-strategy-directories.md)（策略按树形命名）；[ADR 0017](./0017-compat-host-render-layers.md)（compat / host / render 分层）；[ADR 0016](./0016-content-root-props-and-slots.md)（内容根 slot 标记）；目录约定见 [CONTRIBUTING](../../CONTRIBUTING.md)

---

## 背景

ADR 0018 把 `runtime/render` 从 `vue2/` / `vue3/` 改成 `nested/` / `teleport/`。每个策略目录里只有一个实现文件，测试仍各自挂在子目录的 `__test__`。

两套策略还各自手写同一段 bound node → vnode：`resolveDynamicComponent`、把 `key` 打进 props；内容根再套 `markLayerContent`。这段逻辑不依赖嵌套树或 Teleport。它也不属于 `shared`（`shared` 不碰 `compat` 的 `h`）或 `compat`（compat 不感知 `LayerBound` 与内容根标记）。

---

## 决策

`runtime/render` 改成扁平文件。bound node 的 vnode 工厂放在 `runtime/layer-vnode.ts`。

```text
src/runtime/
  layer-vnode.ts                 # createLayerVNode / createLayerContentVNode
  render/
    index.ts                     # isVue2 ? nested : teleport
    nested.ts                    # 嵌套树
    teleport.ts                  # Teleport + parking
```

边界：

- `createLayerVNode(component, props, slots)`：统一 `resolveDynamicComponent`。`key` 属于 props。
- `createLayerContentVNode`：同一组入参，并注入内容根 slot 标记。容器走 `createLayerVNode`，不打 `VUE_LAYERX_CONTENT`。
- `markLayerContent` 仍留在 `shared/layer-content.ts`。
- 策略文件只拼树形：嵌套 default、Teleport / parking / `layer-content-to`、`LayerNoContainer` 投影。
- 选择键仍是 Vue 大版本，`index` 加载时绑定一次。
- Teleport 仍用 `import * as Vue from 'vue'` 取 `Teleport`（D0.19）。

---

## 明确不做

- 不改 `compat`、`runtime/host` 的版本目录。
- 不把 vnode 工厂放进 `shared` 或 `compat`。
- 不上 strategy registry，也不允许运行时切换树形。
- 不改公开 API，不改 0008 已写明的用户可见行为差。

---

## 后果

- `runtime/render` 只剩策略与一次选择。
- 字符串组件名解析和内容根标记各有一个落点。
- 0018 的策略命名仍然有效；**扁平文件与 vnode 工厂落点以本篇为准**。
