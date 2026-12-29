# vue-layerx Demos · AI Chat

模拟 AI 聊天：消息携带 **Widget**（`content + host + props`）。气泡内用 `createLayerLink` 平铺同一份 content，`LinkSlot name="actions"` 就地渲染内容声明的 `actions`；弹窗/抽屉同一 layer 按次切 `container`。`ChatDialog` / `ChatDrawer` 自带「关闭」，内容只声明 `actions`。内容经 `import.meta.glob` + `defineAsyncComponent` 注册（与内容内 `defineLayer` 兼容，见 ADR 0016）。

## 目录结构

```
src/
  app/App.vue
  core/
    layers.ts              # useChatLayer（支持按次换 ChatDrawer）
    ChatDialog.vue         # 壳内关闭 + actions
    ChatDrawer.vue
  chat/
    MessageBubble.vue      # inline: createLayerLink；弹层: useChatLayer
    types.ts               # ChatWidget 协议
    script.ts              # 脚本化意图
  source/
    SourcePanel.vue        # 宽屏（≥1200px）展示当前详情源码与各宿主用法
    CodeBlock.vue
    sources.ts             # ?raw 读取 content 源码，标出 defineLayer / LayerTemplate
    highlight.ts           # 轻量语法高亮
  content/
    registry.ts            # import.meta.glob + defineAsyncComponent → contentComponents
    OrderDetail.vue
    CustomerForm.vue
    RefundForm.vue
    ShipmentTracker.vue
    ApprovalCard.vue
```

## 运行

```bash
pnpm demos:chat     # http://localhost:5175
```

站点部署路径：`/demos/chat/`（见根目录 `pnpm site:build`）。
