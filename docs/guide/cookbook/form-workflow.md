<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/form-workflow/App.vue'
import AppSource from '@docs/examples/form-workflow/App.vue?raw'
import FormSource from '@docs/examples/form-workflow/UserForm.vue?raw'
import AuditSource from '@docs/examples/form-workflow/UserAudit.vue?raw'
import DialogSource from '@docs/examples/form-workflow/BaseDialog.vue?raw'
import DrawerSource from '@docs/examples/form-workflow/BaseDrawer.vue?raw'
import LayersSource from '@docs/examples/form-workflow/layers.ts?raw'
import MessagesSource from '@docs/examples/form-workflow/messages.ts?raw'
</script>

# 表单与审批

把前面几篇里分散的能力串进一个中后台场景：**新建 / 编辑 / 详情 / 审批**。职责与事件契约约定见 [容器与内容的设计哲学](/guide/extra/split-container-content)；对照可看：内容与容器拆分、`LayerTemplate` 投递、`defineLayer` / `closeOn`、按场景拆实例；异步用 [vue-asyncx](https://vue-asyncx.js.org/)。

本例要点：

- **业务收在内容里**：API、校验、`closeOn`、操作按钮；列表只听 `*Done` 刷新
- **壳统一 `action`**：`BaseDialog` 底栏（自带取消 + 业务按钮），`BaseDrawer` 标题右侧；内容一律 `LayerTemplate name="action"`。详情 `view` 仍投递带 tooltip 的警告图标，与壳上「取消」并存——内容补充外壳，不覆盖。
- **离开确认走壳 `beforeClose`**：`UserForm` 在 `defineLayer` 里透传 ElDialog 的 `beforeClose`（脏数据二次确认）。`BaseDialog` 的「取消」调用 `handleClose()`，与点 X / 遮罩同一条路，才会进该钩子——不要直接 `emit(false)` 绕过。成功保存仍是内容 `emit` + `closeOn`，不经 `beforeClose`；不想关就别 `emit`。
- **按场景拆实例（本例）**：`userCreate` / `userEdit` / `userDetail` / `userAudit`，`mode` 与回调写在 `use` 第二参。实际项目也可以只用一个 `UserForm` 实例，在 `open` 时传入 `mode`。
- **审批可页内复用**：`UserAudit` 的 `action` 加 `visible-outside`（同款操作区多一个落点）；「平铺审核」直接嵌组件，不经 Drawer。页内 / 弹层外壳不同，或宿主各有自己的操作区时，见上一篇 [内容跨宿主复用](./content-reuse)。

```vue
<LayerTemplate :to="layer" name="action">…</LayerTemplate>
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'UserForm.vue', code: FormSource },
    { name: 'UserAudit.vue', code: AuditSource },
    { name: 'BaseDialog.vue', code: DialogSource },
    { name: 'BaseDrawer.vue', code: DrawerSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## 为什么这样拆

按**领域**边界分文件 / 实例，而不是按「是不是弹窗」：

- **用户资料（同一领域）**：新增、编辑、详情都是同一份用户数据与表单，收在 `UserForm`，用 `mode` 区分可写 / 只读即可。
- **审批（另一领域）**：通过 / 驳回、二次确认、结果态是审批流程，不是表单保存的变体，所以另起 `UserAudit`（可嵌套只读 `UserForm` 看字段），而不是给表单再加 `mode: 'audit'`。
- **列表（页面领域）**：`App` 只维护自己的列表；不关心弹层里怎么调 API，只在 `createDone` / `updateDone` / `auditDone` 等事件后 `queryUsers()` 刷新自身。

本例弹层实例按场景拆开（`userCreate` / `userEdit` / `userDetail` / `userAudit`），和上面的领域划分一致；合并为更少实例也可以。

## 结构

| 内容 | 职责 | 容器 |
|------|------|------|
| `UserForm` | `create` / `edit` / `view`（只读）、API、`closeOn`、action | Dialog |
| `UserAudit` | 嵌套 `UserForm mode="view"`；驳回/通过与结果态 | Drawer，或页内平铺 |
| `App` | 列表展示；`on*Done` → 刷新；可选嵌 `UserAudit` | — |

审核接口成功即 `auditDone`（列表刷新）；弹层内点「完成」再 `finish` 关层。页内平铺同样走 `finish`，由页面自行决定是否重置/卸卡。`UserAudit` 里嵌套的 `UserForm` 只当普通只读表单用。
