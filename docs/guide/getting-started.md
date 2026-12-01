<script setup>
import DemoBlock from '../.vitepress/theme/components/DemoBlock.vue'
import Demo from '../examples/intro/App.vue'
</script>

# 快速开始

用命令式打开弹层：容器继续用项目里的 Dialog / Drawer，内容写成普通组件。和传统写法的差别见 [对比](/guide/comparison)。

## 安装

```bash
pnpm add vue-layerx
# or
npm install vue-layerx
```

需要 Vue `^3.3.0` 或 `^2.7.0`。同一套 API，Vue 2.7 差异见 [Vue 2.7](/guide/vue2)。

## 三步上手

```ts
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import HelloWorld from './HelloWorld.vue'

// 1. 绑定容器，得到组合式函数
const useDialog = createLayer(ElDialog)

// 2. 绑定内容，得到实例
const dialog = useDialog(HelloWorld)

// 3. 命令式打开
dialog.$open()
```

通常把第 1 步抽到 `composables/dialog.ts`，各页面只做 2、3 步。

<DemoBlock :demo="Demo" preview-only />

## 容器与内容

| | 职责 | 例子 |
|--|------|------|
| **容器** | 显隐、遮罩、标题栏等 | `ElDialog`、`ElDrawer`、项目内 `BaseDialog` |
| **内容** | 普通业务组件，可页内复用 | `HelloWorld`、`UserForm` |

```text
createLayer(容器) → useDialog(内容) → dialog.$open()
```

## 接下来

完整用法见 [用法示例](/guide/examples)。也可先看 [与传统写法对比](/guide/comparison)，或查 [API](/guide/api)。
