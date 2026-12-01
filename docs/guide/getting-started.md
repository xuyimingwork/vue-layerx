<script setup>
import DemoBlock from '../.vitepress/theme/components/DemoBlock.vue'
import Demo from '../examples/intro/App.vue'
</script>

# 上手

vue-layerx 让你用**命令式**打开业务弹层，同时继续使用项目里已有的 Dialog / Drawer / Popup——不必换掉现有弹层容器，也不必为引库再造一套弹窗。

```ts
const useDialog = createLayer(ElDialog)
const dialog = useDialog(HelloWorld)
dialog.$open()
```

<DemoBlock :demo="Demo" preview-only />

> 同一套 API 支持 **Vue 3.3+** 与 **Vue 2.7**（同包；差异见 [Vue 2.7 兼容](/guide/vue2)）。

## 解决什么问题

弹层一多，页面容易堆 `visible` 样板；内容和 Dialog / Drawer 写死在一起后，换容器、页内复用都很痛。vue-layerx 只提供命令式 API，把「容器」和「内容」拆开编排。

## 安装

```bash
pnpm add vue-layerx
# or
npm install vue-layerx
```

需要 Vue `^3.3.0` 或 `^2.7.0`。

## 核心概念

| | 职责 | 例子 |
|--|------|------|
| **容器（container）** | 显隐、遮罩、标题栏等 | `ElDialog`、`ElDrawer`、项目内 `BaseDialog` |
| **内容（content）** | 普通业务组件，可页内复用 | `HelloWorld`、`UserForm` |

```text
createLayer(容器)  →  useDialog(内容)  →  instance.open()
```

## 接下来

完整用法按 README 叙事阅读 [示例](/guide/examples)，需要时查 [API](/guide/api)（站点内悬停可预览签名）。约定与案例见 [最佳实践](/guide/cookbook/)。顶栏 **Demos** 可打开独立示例站。
