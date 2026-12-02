# 内容的事件契约

> 本文假定你已读完 [用法](/guide/examples)。

关层是「宿主对内容事件的反应」，而不是内容去控制弹窗——先设计内容的事件契约，再写 `closeOn` / `when`。细节见 [用事件关闭弹层](/guide/examples#关闭弹窗)。

## 先内容，再弹层反应

先把内容当成普通业务组件（props in / emits out），再声明它在弹层里的默认契约。`UserForm` + `defineLayer`（含 `closeOn`）大致相当于以前的 `UserDialog`。

不要用「内容如何控制弹窗」思考，而要用「弹窗如何基于内容的**事件**作出反应」。反应不对时，优先查是否缺事件或事件数据不够，而不是给内容注入 `close()`。

## `closeOn` / `when` 只管事件条件

- `closeOn`：哪些内容事件触发关层
- `when`：事件**已经发生**后，对载荷的**同步**判断（须 `=== true`）

异步确认（MessageBox 等）不放在 `when` 里：要么 emit 前处理，要么走壳 `beforeClose`。

相关：[为何拆容器与内容](/guide/extra/split-container-content)、[内容与壳的职责](/guide/extra/responsibility)
