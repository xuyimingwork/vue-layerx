# vue-layerx Demos · AI Chat

模拟 AI 聊天：消息携带 **Widget**（`content + host + props`）。气泡内 `component :is` 平铺；弹窗/抽屉同一 layer 按次切 `container`。内容经 `import.meta.glob` + `defineAsyncComponent` 注册（与内容内 `defineLayer` 兼容，见 ADR 0016）。

## 目录结构

```
src/
  app/App.vue
  core/layers.ts           # useChatLayer（支持按次换 ElDrawer）
  chat/
    MessageBubble.vue      # useChatLayer + open({ component: async content })
    types.ts               # ChatWidget 协议
    script.ts              # 脚本化意图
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
