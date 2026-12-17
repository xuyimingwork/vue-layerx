# AI 对话里的业务 UI：同一份组件，怎么塞进气泡、弹窗和抽屉

> 在线体验：[AI Chat Demo](https://xuyimingwork.github.io/vue-layerx/demos/chat/)  
> 安装：`pnpm add vue-layerx@1.3.0`  
> GitHub：[vue-layerx](https://github.com/xuyimingwork/vue-layerx)

---

## 前言

如果你在做 **AI 对话 / Agent 工作台**，大概率已经撞过这些问题：

- 用户说「看看订单」，气泡里要直接铺一张详情卡；
- 字段一多，又要改成弹窗或侧栏抽屉；
- 下一句意图变成「申请退款」，还得换成另一份表单；
- 同样的业务组件，今天嵌在气泡，明天挂在 Dialog，后天又是 Drawer。

中后台那套「模板预埋 + `visible`」写到这里会直接崩——不是风格问题，是模型选错了。

上一篇 [Vue 弹窗新范式](https://juejin.cn/post/7666771393113767982) 里，我们讲过两条原则：

1. **唤起像路由**：`layer.open(...)`，而不是父级 `v-model`；
2. **容器与内容拆开**：业务组件只写业务，Dialog / Drawer 是可替换的壳。

AI 对话不是「额外加分项」，而是把这两条原则逼成刚需。先看四个可点的场景：同一份业务内容，怎么在气泡、弹窗、抽屉之间切换。

---

## 一、先看效果：四个场景

### 场景 1：意图 → 气泡内嵌（inline）

操作：点「看看订单」→ 助手气泡里直接平铺 `OrderDetail`。

![场景 1：订单详情气泡内嵌](./gifs/scene-01-inline-order.gif)

**要点**：前端事先不知道会嵌哪份业务；消息里带上 `content + host: 'inline' + props` 即可。

### 场景 2：同一 content，改成弹窗（dialog）

操作：场景 1 之后，点「用弹窗查看」→ 气泡出现链接 → 点开 Dialog。

![场景 2：同一订单改用弹窗](./gifs/scene-02-same-content-dialog.gif)

**要点**：还是 `OrderDetail.vue`，只是 `host` 从 `inline` 变成 `dialog`。没有第二份「订单弹窗组件」。

### 场景 3：再换成抽屉（drawer）

操作：同一话题下点「用抽屉查看」→ 侧栏打开同一份内容。

![场景 3：同一订单改用抽屉](./gifs/scene-03-same-content-drawer.gif)

**要点**：换的是 **container**（`ElDialog` ↔ `ElDrawer`），不是业务文件。

### 场景 4：换意图 = 换 content（退款表单）

操作：点「申请退款」→ 气泡内嵌表单 → 再切弹窗填写提交。

![场景 4：退款表单多宿主](./gifs/scene-04-refund-multi-host.gif)

**要点**：对话流里 content 可以随时换；宿主策略可以独立决策；提交后靠 `closeOn` 关层。

---

## 二、协议很薄：消息只带 Widget

Demo 里，助手消息除了文案，还可以带一个 Widget：

```ts
type HostMode = 'inline' | 'dialog' | 'drawer'

interface ChatWidget {
  content: string              // 如 'OrderDetail' / 'RefundForm'
  host: HostMode               // 这次用哪种宿主
  props?: Record<string, unknown>
  linkLabel?: string           // dialog / drawer 时气泡里的链接文案
}
```

可以把它想成 **AI / 脚本层的渲染契约**：

- **content**：打开哪份业务组件（按文件名懒加载）；
- **host**：这次塞进气泡、Dialog，还是 Drawer；
- **props**：业务入参（`orderId`、`trackingNo`…）。

气泡侧按 host 分支（bubble 里 `useChatLayer`；`content` 仍是文件名字符串，解析成 `defineAsyncComponent` 再喂给 `:is` / `open`）：

- `host === 'inline'` → `<component :is="resolveContent(widget.content)" v-bind="props" />` 平铺；
- 否则 → 渲染链接，点击时直接 `open`：

```ts
const layer = useChatLayer()

function resolveContent(name: string) {
  const component = contentComponents[name]
  if (!component) throw new Error(`Unknown content: ${name}`)
  return component
}

function onOpenLink() {
  const widget = message.widget
  if (!widget || widget.host === 'inline') return

  const isDrawer = widget.host === 'drawer'
  layer.open({
    component: resolveContent(widget.content), // async 组件，内层 defineLayer 仍生效
    props: widget.props,
    container: {
      component: isDrawer ? ElDrawer : ElDialog,
      props: isDrawer
        ? { size: '420px', direction: 'rtl' }
        : { width: '480px' },
    },
  })
}
```

一次 `open`，**按次指定 content + container**。对话运行时完全不必在页面模板里预埋几十个 Dialog。

---

## 三、传统写法为什么在对话里失效

中后台常见写法：

1. 父页面声明 `visible`；
2. 模板预埋 `<XxxDialog v-model="visible" />`；
3. 内容与 `ElDialog` 焊在同一个文件里。

放到 AI 对话里会同时踩两颗雷：

1. **唤起不可预知**  
   开哪个层、何时开，由意图决定。你不可能把「可能用到的业务弹窗」全预埋进 Chat 页。

2. **宿主会变，内容不该变**  
   同一张订单卡：气泡平铺 / Dialog / Drawer 都要。焊死容器就只能复制三份，或在组件里写一堆环境判断。

对应到 vue-layerx，就是开头那两刀：唤起命令式、容器与内容拆开。下一节会看到，业务逻辑可以继续待在原来的 content 里。

---

## 四、内容组件怎么写才「多宿主可用」

以订单详情为例（简化）：

```vue
<script setup lang="ts">
import { defineLayer, LayerTemplate } from 'vue-layerx'

const props = defineProps<{ orderId?: string }>()
const emit = defineEmits<{ done: [string]; cancel: [] }>()

const layer = defineLayer(() => ({
  props: {
    title: `订单详情 · ${props.orderId ?? ''}`,
    width: '480px',
    // Drawer 用到的字段也可以一起声明，adapter 会按最终容器裁剪
    direction: 'rtl',
    size: '420px',
  },
  content: { closeOn: ['done', 'cancel'] },
}))
</script>

<template>
  <!-- 纯业务 UI：没有 ElDialog / ElDrawer -->
  <OrderDescriptions />

  <!-- 弹层里投到容器 footer；气泡里用 visible-outside 仍渲染 -->
  <LayerTemplate :to="layer" name="footer" visible-outside>
    <ElButton type="primary" @click="emit('done', props.orderId!)">确认</ElButton>
    <ElButton v-if="layer.exists" @click="emit('cancel')">关闭</ElButton>
  </LayerTemplate>
</template>
```

几个对 AI 场景很值钱的细节：

1. **没有容器标签** — 气泡里直接当普通组件用；
2. **`defineLayer` 只在「被当作层打开」时生效** — 页内 / inline 不被弹层配置污染；
3. **`closeOn`** — 内容只 `emit('done')`，关层是宿主契约，不注入 `close()`，内容保持可复用；
4. **`LayerTemplate` + `visible-outside`** — 同一套操作按钮，弹层进 footer，气泡里照样显示；
5. **`layer.exists`** — 区分「当前是否在层里」，inline 时可隐藏「关闭」。

更关键的是职责边界：

- **业务仍在原先的业务组件里** — 查单、校验、提交、状态展示，都还是 `OrderDetail` / `RefundForm` 自己的事，不必为了进对话再拆一层「Chat 专用业务」。
- **对话壳几乎不感知业务** — Chat 页只认识 `content` 名、`host`、`props`；它不知道订单字段长什么样，也不处理退款接口。
- **代码更内聚** — 业务团队继续在自己的 SFC 里迭代；对话侧保持薄调度。两边改动互不拖累，也不会把订单/审批逻辑渗进消息列表。

一句话：宿主可以换，业务组件不用为对话重写一遍。

---

## 五、Dialog / Drawer 怎么用同一套管线

Demo 里默认容器是 Dialog，但允许 **单次 open 换成 Drawer**，并用 `adapter` 做槽位适配（Element Plus 的 Dialog 用 `title`/`footer`，Drawer 常用 `header`/`footer`）：

```ts
export const useChatLayer = createLayer(ElDialog, {
  props: { width: '480px', destroyOnClose: true, appendToBody: true },
  adapter: (fragment) => {
    const container = fragment.container ?? {}
    const slots = container.slots ?? {}
    if (container.component === ElDrawer) {
      const { title, footer, ...rest } = slots
      return {
        ...fragment,
        container: {
          ...container,
          slots: {
            ...rest,
            ...('title' in slots ? { header: title } : {}),
            ...('footer' in slots ? { footer } : {}),
          },
        },
      }
    }
    return fragment
  },
})
```

对对话产品来说，这意味着：

- **产品策略**（这条消息用气泡还是侧栏）可以放在脚本 / Agent 工具结果里；
- **业务实现**不用为每种宿主分叉仓库。

---

## 六、顺带一提：1.3.0 与 vibe coding

上一篇讲范式之后，vue-layerx 又打磨了不少细节，并对 vibe coding 做了专项优化——`llms.txt` / `llms-full.txt` 已打进 npm 包，装上就能用，不必再单独配置。

本篇的 [AI Chat Demo](https://xuyimingwork.github.io/vue-layerx/demos/chat/) 本身就是 AI 生成的：给助手喂清楚「content 与 host 拆开」的心智，它就能把气泡 / 弹窗 / 抽屉这条链路搭出来。完整变更见 [Changelog](https://xuyimingwork.github.io/vue-layerx/changelog)。

---

## 七、你可以从哪里开始

1. **先玩 demo**：[AI Chat](https://xuyimingwork.github.io/vue-layerx/demos/chat/) — 点业务按钮，再切弹窗/抽屉；
2. **接入自己的项目**：

```bash
pnpm add vue-layerx@1.3.0
# 或 npm i vue-layerx@1.3.0
```

3. **更深的设计推导**（若需要）：
   - [Vue 弹窗新范式](https://juejin.cn/post/7666771393113767982)
   - [做命令式弹窗工具应该考虑什么](https://juejin.cn/post/7665574563510321203)

---

## 结语

AI 对话页真正稀缺的，不是又一个「能 `open()` 的 Dialog 封装」，而是：

> **业务内容保持普通组件；宿主（气泡 / 弹窗 / 抽屉）可以按次替换；唤起可以在运行时由意图决定。**

[AI Chat Demo](https://xuyimingwork.github.io/vue-layerx/demos/chat/) 把这句话做成了可点的流程。欢迎试用，也欢迎在 GitHub 提 Issue / Discussion：  
[https://github.com/xuyimingwork/vue-layerx](https://github.com/xuyimingwork/vue-layerx)

