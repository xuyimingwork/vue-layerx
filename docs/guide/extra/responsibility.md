# 内容与壳的职责

> 本文假定你已读完 [用法](/guide/examples)。

## 确定归内容，取消归壳

| 意图 | 放哪 | 怎么关 |
|------|------|--------|
| 确定 / 保存 / 提交 | **内容**（常经 `LayerTemplate` 投到壳的 `action`） | `emit` + `closeOn` |
| 取消 / 关掉弹层 | **壳**（与 X / 遮罩同一条关层管线） | 容器关层（如 `handleClose`），可选 `beforeClose` |

并排只是 footer 排版，归属不同：内容补充外壳，不覆盖。

**例外**：壳没有取消、页内复用、或按钮语义是「完成某步」而非放弃编辑（例如审核结果页的「完成」）——由内容自管，确认放在 **emit 之前**。壳已提供统一取消时，内容再写一个 `emit('cancel')` + `closeOn` 的取消，容易和 `beforeClose` 分叉，应避免。

示范见 [表单与审批](/guide/cookbook/form-workflow)。

## 离开确认走壳 `beforeClose`

脏数据离开（X / 遮罩 / 壳上取消）用容器的 `beforeClose`，可在内容的 `defineLayer` 里与标题等一起声明。壳上「取消」须走容器内部关层（例如 ElDialog 的 `handleClose()`），**不要**直接 `emit('update:modelValue', false)` 绕过。

成功保存仍走内容 `emit` + `closeOn`，通常不经 `beforeClose`。框架**不**提供 layer 级 `onBeforeClose`。

相关：[内容的事件契约](/guide/extra/event-contract)、[排错](/guide/extra/troubleshooting)
