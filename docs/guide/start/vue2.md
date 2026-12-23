# Vue 2.7 兼容说明

`vue-layerx@1.1+` 同一包支持 Vue 2.7 与 Vue 3.3+，公开 API 一致。使用方式可直接参考 Vue 3 文档（[快速开始](/guide/start/getting-started)、[用法](/guide/basics/usage)）；下面只列需要留意的差异。

## 安装

```bash
pnpm add vue-layerx
# 需要 vue@^2.7
```

```ts
import { createLayer } from 'vue-layerx'
```

直接从主入口引入即可，没有 `vue-layerx/vue2` 子路径。

## 与 Vue 3 的差异

| 场景 | Vue 3 | Vue 2.7 |
|------|-------|---------|
| 默认容器 `model` | `modelValue` | `value` |
| 打开后换 `container.component` | content 状态可保留 | content 会重新挂载，状态丢失 |

## 容器 model

Vue 2.7 默认按 `value` / `input` 绑定显隐，一般可省略 `model`。Element UI Dialog 等使用 `visible` 时需显式声明：

```ts
// Vue 2.7 默认（可省略）
const usePopup = createLayer(MyPopup)

// Element UI Dialog
const useDialog = createLayer(ElDialog, { model: 'visible' })
```

## 官方示例

- [Vue 2.7 + Element UI](/demos/vue2/)
- [Vue 3 + Element Plus](/demos/vue3/)
- [AI Chat 场景](/demos/chat/)
- [后台管理场景](/demos/admin/)

## 支持说明

Vue 2 已 EOL，但本库仍将 Vue 2.7 作为正式运行时目标，可放心使用；兼容问题会持续修复。

关键路径有 Vue 2.7 集成测试覆盖，详见 [测试与覆盖率](/guide/reference/testing)。工程决策背景见 [ADR 0008](https://github.com/xuyimingwork/vue-layerx/blob/main/docs/adr/0008-vue-2-7-adaptation.md)。
