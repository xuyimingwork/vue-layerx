# vue-layerx Demos · Admin

常见后台「用户管理 / 订单管理」：同一份 `UserDetail` / `OrderDetail` 可进 `DetailLayout`、`DetailDialog`、`DetailDrawer`。Content 只声明 `LayerTemplate name="actions"`；三个宿主在主体里全局决定落点：

- `DetailLayout`：底部浮动 toolbar
- `DetailDialog`：footer
- `DetailDrawer`：header 右侧（header-end）

路由直接使用布局组件：`AppLayout` 负责外层布局与 `RouterView`，`DetailLayout` 负责详情布局与 `RouterView`。`DetailLayout` 通过 `createLayerLink` 读取详情页（`LinkContent` 渲染的页面）用 `defineLayer` / `LayerTemplate` 声明的容器侧配置，再用 `getLinkProp` 读取 `title`、用 `LinkSlot` 渲染 `actions`，`UserDetail` / `OrderDetail` 无需拆出独立路由壳组件即可落到 `DetailLayout`。

路由出口用 `KeepAlive` 缓存页面：`AppLayout` 只缓存列表页（`include` `UserList` / `OrderList`，按匹配到的路由记录做 key，不随 id / query 变化拆出多份实例）；`DetailLayout` 内层按路由名缓存详情内容。列表页在 `onDeactivated` 里关闭 Dialog / Drawer，避免缓存页的弹层残留。

## 运行

```bash
pnpm demos:admin     # http://localhost:5176
```

站点部署路径：`/demos/admin/`（见根目录 `pnpm site:build`）。
