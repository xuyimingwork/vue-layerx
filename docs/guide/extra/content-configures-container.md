# 为何内容可以配置容器

> 本文假定你已读完 [用法](/guide/examples)。

一份可复用的内容，作为弹层打开时通常还有默认契约：标题、宽度、哪些事件该关层等。这些跟**这份内容**绑定，而不是跟某一个调用页绑定。

因此允许在内容里用 `defineLayer` 声明容器侧默认（以及默认 `closeOn`、`beforeClose`）。内容仍然是普通组件：完成业务只 `emit`，不去调 `close()`；容器的默认表现跟内容文件放在一起，换调用方也能带着走。

若这些只写在各个 `open` / 业务页上，契约会散落，复用时容易漏、容易漂移。

标题、宽度、`closeOn`、`beforeClose` 等默认契约用 `defineLayer` 与内容 co-locate；调用方用 `useDialog` / `open` 覆盖当次行为。详见 [在内容组件里配置弹层](/guide/examples#内容组件配置)、[配置如何合并](/guide/examples#配置逻辑与优先级)。

相关：[内容的事件契约](/guide/extra/event-contract)、[为何使用方还能覆盖](/guide/extra/override)
