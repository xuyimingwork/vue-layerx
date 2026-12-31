<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/content-reuse/App.vue'
import AppSource from '@docs/examples/content-reuse/App.vue?raw'
import PanelSource from '@docs/examples/content-reuse/NotePanel.vue?raw'
import NestedDemo from '@docs/examples/content-reuse/NestedApp.vue'
import NestedAppSource from '@docs/examples/content-reuse/NestedApp.vue?raw'
import ReviewSource from '@docs/examples/content-reuse/ReviewPanel.vue?raw'
import LinkDemo from '@docs/examples/content-reuse/LinkApp.vue'
import LinkAppSource from '@docs/examples/content-reuse/LinkApp.vue?raw'
import OrderSource from '@docs/examples/content-reuse/OrderPanel.vue?raw'
import LayersSource from '@docs/examples/content-reuse/layers.ts?raw'
import MessagesSource from '@docs/examples/content-reuse/messages.ts?raw'
</script>

# 内容跨宿主复用

同一份内容常会在不同宿主间复用：既嵌在页面里，又用弹层打开。正文可以原样复用，麻烦的是操作按钮放在哪。弹层里多半要投到壳的操作区；页内可能留在正文旁边，也可能由页面宿主自己提供一块操作区。

`LayerTemplate` 默认只投进插槽，原位置不再渲染。两边都要看见时，按**操作区由谁提供、外壳是否相同**选写法：

| 场景 | 做法 |
|------|------|
| 同款操作区，只是多一个落点 | 库内 `visible-outside` |
| 页内 / 弹层外壳不同（嵌套、布局差很多） | 内层 markup 复用一次，外壳按 `layer.exists` 分叉（本篇用 VueUse [`createReusableTemplate`](https://vueuse.org/core/createreusabletemplate/) 示范；也可用别的模板复用手段） |
| 页内和弹层各有自己的操作区 | 内容只声明一次按钮，页内用 `createLayerLink` 接收 |

本篇统一把操作区的插槽叫 `action`。示例里的 `ElDialog` 用的是 `footer`，所以在 `layers.ts` 里用 [adapter](/guide/basics/adapter) 做了映射。

关层仍走 `emit` + `closeOn`，不要按 `exists` 分支去关。

## 场景一：同款操作区 · `visible-outside`

仍包在同一个 `LayerTemplate` 里：弹层投进目标槽，页内就地再渲一份。markup 与样式两边一致，不必用 `exists` 切 class——留白交给正文布局或壳的操作区即可。

```vue
<LayerTemplate :to="layer" name="action" visible-outside>
  <ElButton @click="emit('preview', text)">预览</ElButton>
  <ElButton type="primary" @click="emit('save', text)">保存</ElButton>
</LayerTemplate>
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'NotePanel.vue', code: PanelSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

下一篇 [表单与审批](./form-workflow) 的审批页内复用，也是这一场景。

## 场景二：页内 / 弹层外壳不同

若一边是侧栏竖排 + 标题，一边是弹层底部横排，外壳已经不是「同一块」。这时不宜再靠 `visible-outside` 硬撑同一棵树；应把**内层操作组**复用一次，外壳按 `exists` 各写一套。

下面用 VueUse 的 `createReusableTemplate` 做示范（**外部可选依赖**，不是 vue-layerx 的能力）：

```ts
const { define: DefineActions, reuse: ReuseActions } = createReusableTemplate()
```

```vue
<DefineActions>…驳回 / 更多 / 通过…</DefineActions>

<LayerTemplate v-if="layer.exists" :to="layer" name="action">
  <div class="layer-actions"><ReuseActions /></div>
</LayerTemplate>
<aside v-else class="side-panel">
  <p class="side-panel__title">审核操作</p>
  <div class="side-panel__stack"><ReuseActions /></div>
</aside>
```

<DemoBlock
  :demo="NestedDemo"
  :files="[
    { name: 'NestedApp.vue', code: NestedAppSource },
    { name: 'ReviewPanel.vue', code: ReviewSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## 场景三：页内 / 弹层各有自己的操作区 · `createLayerLink`

如果页面和弹层各自有固定的操作区，就把**操作区交给宿主**。内容组件照常把按钮投到 `action`，不需要 `visible-outside`，也不用判断 `layer.exists`。

页内用 `createLayerLink` 接收：`LinkContent` 渲染内容，`LinkSlot` 把按钮放进页面自己的操作区。弹层照常打开，按钮会落在它的 `action` 里。

```ts
const { LinkContent, LinkSlot } = createLayerLink()
```

```vue
<header class="page-header">
  <h3>订单详情</h3>
  <div class="page-actions">
    <LinkSlot name="action" />
  </div>
</header>
<LinkContent :as="OrderPanel" @ship="onShip" />
```

<DemoBlock
  :demo="LinkDemo"
  :files="[
    { name: 'LinkApp.vue', code: LinkAppSource },
    { name: 'OrderPanel.vue', code: OrderSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

更多用法见 [弹窗外的内容组件](/guide/basics/usage#弹窗外的内容组件)。

## 下一步

综合业务串场见 [表单与审批](./form-workflow)。`LayerTemplate` 基础用法见 [向弹层投递插槽](/guide/basics/usage#插槽投递)。
