# SSR 与限制

## SSR

可以在 Nuxt、Vite SSR 等项目里正常安装和 import。弹层本身是**客户端 UI**：

- `open()` 没有调用时机限制。服务端没有 DOM 时只更新打开状态，不挂弹层，也不抛错  
- 打开状态与挂载状态相互独立：实例可以 `visible === true` 却尚未挂载 portal（含 SSR，以及挂载失败之后）  
- 客户端会重新执行 `setup`，同一处 `open()` 会在有 DOM 时挂上弹层  
- 模块单例的 `bindHost()` 在客户端 setup 同步阶段调用  
- 服务端 HTML **不会**带上弹层内容  

## 使用上的限制

- 模块顶层单例要在 App / ConfigProvider 子树里 `bindHost()`（见 [上下文与生命周期](/guide/basics/context-lifecycle)）
- 字符串组件名（如 `useDialog('UserForm')`）依赖已绑定的 Host 上下文；模块级单例使用字符串组件名时须先 `bindHost()`，否则 `app.component(...)` 的全局组件无法解析
- `open({ ... })` 只接受普通对象；要跟着数据变的默认值，写在 `createLayer` / `defineLayer` / `useDialog` 等处（见 [用法 · 基本用法](/guide/basics/usage#基本用法)）
- `LayerTemplate` 的 `name` 必须和目标插槽一致；对不上就不会显示（和普通 Vue 插槽一样）  

## 相关

- [渐进式迁移](/guide/basics/usage#渐进式迁移)
