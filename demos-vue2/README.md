# vue-layerx Demos · Vue 2.7

Element UI 示例，验证 Vue 2.7 适配（尤其 `model: 'visible'`）。

## 运行

```bash
# 仓库根目录
pnpm demos:vue2   # → http://localhost:5174
```

## Demo

| 示例 | 关注点 |
|------|--------|
| 三行打开 | `createLayer(Dialog, { model: 'visible' })` |
| 列表 CRUD | `open({ props })` + 双向 `LayerTemplate` |
| confirm() | Promise 确认框 |
| $attrs 透传 | 外壳只声明部分 props，其余经 `$attrs` 转到内部 Dialog |
| RouterView 作 `:as` | Vue 2 把 `RouterView` 组件交给 `LinkContent`；详情页 `defineLayer` 落到 `PageShell` |

站点部署路径：`/demos/vue2/`。完整 Vue 3 示例见 `demos-vue3/`；AI 聊天多宿主场景见 `demos-chat/`；后台管理多宿主场景见 `demos-admin/`。
