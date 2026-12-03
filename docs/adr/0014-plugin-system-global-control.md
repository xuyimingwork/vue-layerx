# ADR 0014：插件体系与显式挂载的全局管控

- **状态**：Proposed（待讨论，未实现）
- **日期**：2026-12-03
- **关联**：[ADR 0010](./0010-no-framework-before-close.md)（不提供框架级 `onBeforeClose`）；[ADR 0005](./0005-content-self-contained-close-on.md)（content 不持有 `close`）；[ADR 0006](./0006-instance-state-as-getters.md)（实例状态只读 getter）

---

## 背景

当前 `vue-layerx` 的扩展点只有 `adapter`（见 `src/api/create-layer.ts`、`src/runtime/layer-view.ts`）。`adapter` 是**纯配置变换**：

- 挂在 `createLayer` 的 `create` 层，渲染时把合并后的 fragment 交给它，返回值直接用于显示；
- 只能拿到 fragment，拿不到实例，没有生命周期，也没有副作用的合理位置。

因此它能解决“最终配置必须如此”的问题，但无法解决下列需求：

1. **全局管控**：如路由切换、登录失效时关闭所有弹窗；
2. **横切能力**：埋点、日志、弹窗计数、并发限制等，不应侵入核心；
3. **可观测性**：目前没有办法枚举“当前处于打开状态的实例”。

现有实例之间互不知晓：`createLayerInstance` 每次调用都独立创建 `state`、`store` 和挂载点，core 中没有注册表。

---

## 问题

1. 全局管控的能力应放在核心 API 中，还是通过插件提供？
2. 插件与 `adapter` 的职责如何划分，避免语义混乱？
3. “全局”的范围是显式挂载，还是应用级默认生效？
4. 插件钩子能否影响关闭结果（例如阻止关闭）？

---

## 备选

| | A. 核心内置全局 API | B. 插件体系 + 显式挂载（推荐） | C. 插件体系 + 应用级默认插件 |
|--|--|--|--|
| 形式 | `closeAllLayers()` 等全局函数，core 内置注册表 | `createLayer(…, { plugins: [manager] })`，manager 为普通插件 | 提供应用级默认插件入口，所有 `createLayer` 自动接入 |
| 管控范围 | 所有实例 | 仅挂载了该 manager 的工厂 | 默认所有实例，个别可显式退出 |
| Tree-shaking | 注册表始终打入 core | 不用则不打包 | 默认接入时无法 tree-shake |
| 测试隔离 | 需全局清理 | 每个 manager 独立，天然隔离 | 需要额外的重置机制 |
| 隐式状态 | 有 | 无（显式依赖） | 有（默认插件是隐式全局） |
| 对 ADR 0010 | 无直接冲突，但需谨慎控制 close 语义 | 钩子只通知，不 veto，兼容 | 同左，但默认接入放大风险 |

---

## 决策（提议）

### 1. 采用方案 B：插件体系 + 显式挂载

在 `createLayer` 的 `create` 层增加 `plugins?: LayerPlugin[]`，仅在 create 层生效，不参与 `mergeFragment` 的 props 合并。`clone()` 复用 create 层，因此克隆实例自动继承同一组插件。

### 2. 插件接口（草案）

```ts
export interface LayerPlugin {
  name?: string
  onCreate?: (instance: LayerInstance) => void
  onOpen?: (instance: LayerInstance) => void
  onClose?: (instance: LayerInstance, payload: LayerClosePayload) => void
  onUnmount?: (instance: LayerInstance) => void
}
```

钩子挂在 `src/runtime/layer-instance.ts` 的 `open`、`close`、`dispose` 等路径上。

### 3. 约束

1. **钩子只通知，不 veto。** 钩子的返回值被忽略，不能阻止或延迟关闭。这与 ADR 0010 保持一致，插件不能成为框架级 `onBeforeClose` 的后门。
2. **不暴露内部实现。** 钩子不向插件暴露 `store`、`layer-view` 或 VNode 等内部结构，避免内部重构时破坏插件契约。
3. **与 `adapter` 分工。** `adapter` 只做同步的配置变换，不做副作用；插件只做副作用，不改配置。二者不合并。
4. **默认不接入。** 不提供应用级默认插件（即不采用方案 C）。未挂载的工厂不受任何管控。

### 4. 管理插件 `createLayerManager()`（草案）

```ts
const layerManager = createLayerManager()

export const useDialog = createLayer(ElDialog, {
  plugins: [layerManager],
})

layerManager.closeAll()     // 关闭所有受管实例
layerManager.unmountAll()   // 彻底卸载（测试清理、微前端卸载）
layerManager.getActive()    // 当前打开中的实例快照（只读）
```

- manager 内部维护一个仅包含“当前打开中”实例的集合；`onOpen` 加入，`onClose` / `onUnmount` 移除。
- `closeAll` 遍历前先拷贝快照，防止关闭过程中打开新弹窗导致遍历异常。
- `closeAll` 通过 `instance.close()` 关闭，走正常的关闭管线。

---

## 后果

- 新增一个扩展点，但 core 的改动面较小（一组可选钩子 + 一个配置项）。
- 全局管控不是“真全局”，而是“同一 manager 下的全局”。文档需要明确告诉用户：不挂载就不受控。
- 后续若要增加新能力（埋点、弹窗栈等），优先以插件形式实现，不再扩展 core。

---

## 待定项

1. **`closeAll` 的 `source`**：现有 `source` 为 `content` / `container` / `instance` / `unmount`。是否新增 `manager`（或 `closeAll`）值，用于让业务区分“被全局关闭”和“用户取消”？倾向于新增。
2. **`getActive()` 是否响应式**：返回快照（非响应式）还是 `computed` 形式，便于在模板中展示弹窗数量？
3. **是否支持 `use` 层插件**：目前只在 `create` 层提供。是否需要为某次 `useLayer` 单独追加插件，尚无明确场景，暂不支持。
4. **钩子的 payload 形状**：`onOpen` / `onClose` 是否需要额外的上下文（如打开来源）。初版只传实例与 `LayerClosePayload`，按需再扩展。
5. **插件执行顺序与异常**：多个插件的钩子按数组顺序同步执行；单个插件抛错是否吞掉并 `warn`，还是中断关闭。倾向于 `warn` 后继续，保证关闭不被插件阻塞。

---

## 决策记录

| 项 | 结论 |
|----|------|
| 全局管控形式 | 插件体系 + 显式挂载（方案 B） |
| 默认全局接入 | 不做（方案 C 暂不采纳） |
| 钩子能否阻止关闭 | 不能，只通知（与 ADR 0010 一致） |
| `adapter` 与插件 | 分工：adapter 改配置，插件做副作用，不合并 |
| 当前状态 | Proposed，待确认后实现 |
