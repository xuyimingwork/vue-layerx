# 排错：关不了或不该关

1. 内容是否 `emit` 了约定事件？载荷是否够 `when` 判断？
2. `closeOn` 是否被 `use` / `open` 盖掉？
3. 壳取消是否绕过了 `beforeClose`？
4. 插槽名是否与容器一致？（见 [LayerTemplate](/guide/examples#插槽投递)）

相关进阶：[等待弹层结果](/guide/examples#promise-式打开弹窗并等待结果)、[上下文与生命周期](/guide/context-lifecycle)、[Adapter](/guide/adapter)、[容器与内容未拆分](/guide/no-container)。实践案例见侧栏「实践」分组。
