# 为何使用方还能覆盖

> 本文假定你已读完 [用法](/guide/examples)。

默认不等于终局。当次要改标题、项目要统一宽度、某次打开不想点遮罩就关——调用方必须还能盖过前面的默认。

所以 `createLayer`、`defineLayer`、`useDialog`、`open` 都可以写配置。需要「合并完仍按项目约定钉死」时，再用 [adapter](/guide/adapter)。

默认跟内容走、使用方又能盖，同一项配置就会出现在好几个地方——「标题到底听谁的」见 [配置如何合并](/guide/examples#配置逻辑与优先级)。

相关：[为何内容可以配置容器](/guide/extra/content-configures-container)
