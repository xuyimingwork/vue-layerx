# ADR 0015：`LayerInstance` 暴露只读 `confirming`，区分 confirm 会话与普通 open

- **状态**：Proposed（待实现）
- **日期**：2026-12-03
- **关联**：[ADR 0006](./0006-instance-state-as-getters.md)（实例状态用只读 getter；开闭只走 `open` / `close` / `confirm`）；[ADR 0011](./0011-dollar-open-content-props-sugar.md)（`$confirm` 糖）；实现位置 [`layer-instance.ts`](../../src/runtime/layer-instance.ts)

---

## 背景

`LayerInstance` 的 `visible` 只表示“弹窗是否打开”。`open()` 和 `confirm()` 都会把 `state.visible` 置为 `true`，因此仅凭 `visible` 无法判断当前打开是普通 `open` 还是 `confirm` 会话。

库内部已经有这个状态：`confirm()` 会在打开前把 `confirming` 设为非空，`close()` 时清空。但它是普通的 `let` 变量，没有暴露给使用方。

这会带来实际问题：

- 调用方想知道“确认是否进行中”（例如按钮 loading、禁用二次触发、区分提示文案）时，只能自己复刻一份标记。
- 复刻的标记要靠 `busy` 分支和 `finally` 同步。如果处理不当，`busy` 的 reject 会把标记错误地清掉，导致状态错乱。
- 这份镜像状态和库内部状态形成“双份真相”，与 ADR 0006 中“整对象、不要让使用方拼凑状态”的方向相悖。

---

## 问题

如何让使用方可靠地读取“当前是否处于 confirm 会话中”，同时：

1. 保持 ADR 0006 规定的形式（只读 getter，不用 `Ref`，不提供 setter）；
2. 不新增开闭入口；
3. 响应式读取可用于模板、`computed`、`watch`。

---

## 备选

| | A. 不暴露，调用方自行维护标记 | B. 用 `visible` 近似 | C. 只读 getter `confirming` | D. 暴露会话对象（如 `session` / `pending` Promise） |
|--|------------------------------|----------------------|----------------------------|------------------------------------------------------|
| 是否区分 open / confirm | 能，但靠调用方维护 | 不能（仅在只用 `confirm` 时等价） | 能 | 能 |
| 公开 API 增量 | 无 | 无 | 一个只读属性 | 一个对象及其生命周期语义 |
| 双份真相 | 有 | 无 | 无 | 无 |
| 与 ADR 0006 一致 | 一致 | 一致 | 一致 | 需新的概念与约定，偏离“状态字段是 getter” |
| 实现成本 | 无（库侧） | 无 | 一行 getter + 类型 + 文档 + 测试 | 较高，需设计会话对象的字段与清理时机 |

---

## 决策

采用 **C**：新增只读 getter `confirming`。

```ts
get confirming() {
  return state.visible && confirming !== null
}
```

### 1. 语义

- `true`：当前弹窗处于 `confirm()` / `$confirm()` 会话中，即 Promise 尚未结束。
- `false`：包括普通 `open()` 打开的情况，以及弹窗关闭的情况。

### 2. 形式约定（沿用 ADR 0006）

- 只读 getter，读作 `dialog.confirming`，不是 `ComputedRef`，不带 `Ref` 后缀。
- 不提供 setter。开闭仍只走 `open` / `close` / `confirm`。
- 使用 `state.visible &&` 显式绑定响应式依赖。`confirming` 本身是普通变量，不能单独依赖它做响应式。

### 3. 依赖的不变式

该 getter 的正确性依赖以下不变式，实现与测试都应保护它：

- `confirm()` 先设置 `confirming`，再调用 `open()` 把 `state.visible` 置为 `true`，两步在同一同步调用内完成；
- `close()` 先清空 `confirming`，再把 `state.visible` 置为 `false`，同样同步完成；
- 因此 `confirming !== null` 时，`visible` 必为 `true`。

`state.visible &&` 的写法即使在不变式被破坏时，也能保证不会在弹窗关闭时返回 `true`。

### 4. 与 ADR 0006 的关系

ADR 0006 中“字段为 `visible` / `content` / `container`”描述的是当时的状态，不是白名单。新增只读状态字段遵循同样的形式约定，不需要修改 ADR 0006 的决策。

---

## 后果

- 公开 API 增加一个只读属性 `confirming: boolean`，它是纯查询，不引入新的开闭入口。
- 调用方可以用 `dialog.confirming` 决定 UI 状态，替代自行维护的镜像标记，也不再需要为 `busy` 写 `finally` 守卫。
- 需要同步：
  - `src/types/instance.ts`：在 `LayerInstance` 上加 `readonly confirming: boolean` 与 JSDoc；
  - `src/runtime/__test__/layer-instance.test.ts`：覆盖普通 `open` 为 `false`、`confirm` 进行中为 `true`、resolve / reject 之后为 `false`、`unmount` 时为 `false`；
  - 文档：`README.md` 实例属性表，`docs/shared/{zh,en}/api.md`，`docs/guide/reference/api.md`，`docs/en/guide/reference/api.md`，以及 `docs/.vitepress/api-ref-data.{zh,en}.json` 中的属性表。
- 文档中应注明：`confirming` 为 `true` 时，`open` / `$open` 会被忽略，`confirm` / `$confirm` 会 reject `busy`。
- 本 ADR 只决定 `confirming` 的形式与语义，不改变 `busy`、忽略 `open` 等既有行为。

---

## 待定

- 是否需要在 `confirming` 为 `true` 时提供会话进行中的更多信息（例如 `confirm` 的 `config` 快照）。目前不提供，需要时再以新 ADR 讨论。
