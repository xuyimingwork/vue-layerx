# vue-layerx Demos · Admin

常见后台「用户管理」：同一份 `UserDetail` 可进 `DetailLayout`、`DetailDialog`、`DetailDrawer`。Content 只声明 `LayerTemplate name="actions"`；三个宿主在主体里全局决定落点：

- `DetailLayout`：底部浮动 toolbar
- `DetailDialog`：footer
- `DetailDrawer`：header 右侧（header-end）

布局组件不持有 `RouterView`。带路由出口的组件统一放在 `src/router/`，并以 `Route` 结尾：`AppRoute` 渲染 `AppLayout`，`DetailRoute` 用 `RouterView` 插槽取出匹配页 VNode，交给 `LinkContent` 的 `:as`，把 `UserDetail` 投到 `DetailLayout`。

## 运行

```bash
pnpm demos:admin     # http://localhost:5176
```

站点部署路径：`/demos/admin/`（见根目录 `pnpm site:build`）。
