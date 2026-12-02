# 为何拆容器与内容

> 本文假定你已读完 [用法](/guide/examples)。

内容本质上是**业务模块**：表单、详情、筛选面板。它应当大体上与 Dialog / Drawer / Popup **无关**——才能嵌在页面里，也能换容器打开。

容器只负责显隐、遮罩、标题栏等。vue-layerx 编排的是「容器 × 内容」，而不是再造一套 Modal。

相关：[为何内容可以配置容器](/guide/extra/content-configures-container)、[设计思路](/guide/design)
