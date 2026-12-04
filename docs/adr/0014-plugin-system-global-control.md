# ADR 0014：插件体系与显式挂载的全局管控

- **状态**：Proposed（待讨论，未实现）
- **日期**：2026-12-03（修订：2026-12-04）
- **关联**：[ADR 0010](./0010-no-framework-before-close.md)（不提供框架级 `onBeforeClose`）；[ADR 0005](./0005-content-self-contained-close-on.md)（content 不持有 `close`）；[ADR 0006](./0006-instance-state-as-getters.md)（实例状态只读 getter）；[ADR 0008](./0008-vue-2-7-adaptation.md)（Vue 2.7 适配）；[ADR 0015](./0015-confirming-getter.md)（`confirming` 只读 getter）

---

## 背景

当前 `vue-layerx` 的扩展点只有 `adapter`（见 `src/api/create-layer.ts`、`src/runtime/layer-view.ts`）。`adapter` 是**纯配置变换**：

- 挂在 `createLayer` 的 `create` 层，渲染时把合并后的 fragment 交给它，返回值直接用于显示；
- 只能拿到 fragment，拿不到实例，没有生命周期，也没有副作用的合理位置。

因此它能解决“最终配置必须如此”的问题，但无法解决下列需求：

1. **全局管控**：如路由切换、登录失效时关闭所有弹窗，或微前端卸载 / 测试结束时彻底清理 portal；
2. **横切能力**：埋点、日志、弹窗耗时统计、弹窗计数、弹窗栈、FIFO 淘汰型并发上限等，不应侵入核心；
3. **可观测性**：目前没有办法枚举“当前处于打开状态的实例”。

现有实例之间互不知晓：`createLayerInstance` 每次调用都独立创建 `state`、`store` 和挂载点，core 中没有注册表。

---

## 问题

1. 全局管控的能力应放在核心 API 中，还是通过插件提供？
2. “全局”的范围是显式挂载，还是应用级默认生效？
3. 插件协议应采用**多生命周期钩子**，还是**单入口 `setup(handle)` + 返回值清理**？
4. `LayerHandle` 应采用**白名单代理镜像**，还是**可断链的 `instance` 盒子 + 插件专属能力**？
5. 插件的边界划在哪里：像“最多同时打开 10 个弹窗”这类并发控制，以及与 `adapter` 的职责应如何分工？

---

## 备选

### 1. 全局管控形态

| | A. 核心内置全局 API | B. 插件体系 + 显式挂载（倾向） | C. 插件体系 + 应用级默认插件 |
|--|--|--|--|
| 形式 | `closeAllLayers()` 等全局函数，core 内置注册表 | `createLayer(…, { plugins: [manager] })`，manager 为普通插件 | 提供应用级默认插件入口，所有 `createLayer` 自动接入 |
| 管控范围 | 所有实例 | 仅挂载了该 manager 的工厂 | 默认所有实例，个别可显式退出 |
| Tree-shaking | 注册表始终打入 core | 不用则不打包 | 默认接入时无法 tree-shake |
| 测试隔离 | 需全局清理 | 每个 manager 独立，天然隔离 | 需要额外的重置机制 |
| 隐式状态 | 有 | 无（显式依赖） | 有（默认插件是隐式全局） |
| 对 ADR 0010 | 无直接冲突，但需谨慎控制 close 语义 | 只通知，不 veto，兼容 | 同左，但默认接入放大风险 |

### 2. 插件协议形态

| | 协议 I：多钩子直曝 `LayerInstance`（初版草案） | 协议 II：单入口 `setup(handle)` + 返回值清理（倾向） |
|--|--|--|
| 接口表面 | `onCreate` / `onOpen` / `onClose` / `onUnmount` 多个钩子 | 仅 1 个入口 `setup(handle): (() => void) \| void` |
| 命名冲突 | 控制器对象同时作为插件时，容易占用多个方法名 | 仅占 `setup` 一词，与 `closeAll` / `active` 等业务方法完全正交 |
| 实例级状态 | 需插件自建 `WeakMap<LayerInstance, State>` | `setup` 每次为单实例创建独立闭包，局部变量即实例态（如耗时统计） |
| 卸载清理 | 依赖插件额外实现 `onUnmount` 钩子 | 返回清理函数，对齐 Vue `watch` / `onScopeDispose` 心智，销毁时逆序执行 |

### 3. `LayerHandle` 形态

| | 形态 A：白名单代理镜像（`visible` / `unmounted` / `close` / `unmount` + `on`） | 形态 B：可断链 `instance` 盒子 + 插件能力（`instance` + `on`，倾向） |
|--|--|--|
| 命名空间 | 与 `LayerInstance` 共享平铺属性，后续扩展插件能力易与实例属性冲突 | **`handle.instance` 归实例能力，`handle` 自身归插件能力**，彻底隔离 |
| API 维护成本 | 需维护一份 `LayerInstance` 的缩水镜像，新增 `confirming` 等字段时需同步转发 | 零冗余，`LayerInstance` 本身即公开 API，自动继承其全部演进 |
| 响应式与终态 | `unmounted` 需额外维护响应式字段 | 底层 `shallowRef<LayerInstance \| null>`，`handle.instance === null` 即已销毁且天然响应式 |
| 防内存泄漏 | 物理隔离，外部拿不到原始 `instance` | 约定隔离：集合只存 `handle`，用时 `handle.instance?.xxx`；销毁时 `shallowRef` 置空即断链（不阻止用户手动缓存裸 `instance`） |

---

## 决策（提议）

当前倾向：**方案 B（显式挂载）+ 协议 II（单入口 `setup(handle)` + 返回值清理）+ 形态 B（`handle.instance` 盒子 + `handle.on`）**。

### 1. 显式挂载与继承

- 在 `createLayer` 的 `create` 层增加 `plugins?: LayerPlugin[]`；
- `plugins` 仅在 `create` 层生效，不参与 `mergeFragment` 的 props 合并；
- `instance.clone()` 复用 `create` 层配置，克隆出的子实例独立执行一遍 `plugins`，拥有各自专属的 `LayerHandle`。

### 2. 极简插件协议与句柄（草案）

```ts
export type LayerHandleEvents = {
  open: () => void
  close: (payload: LayerClosePayload) => void
}

/** 暴露给插件的句柄：可断链实例引用 + 插件侧专属能力 */
export interface LayerHandle {
  /** 存活时指向公开的 LayerInstance，unmount 后置为 null（响应式） */
  readonly instance: LayerInstance | null
  on: <K extends keyof LayerHandleEvents>(
    event: K,
    listener: LayerHandleEvents[K],
  ) => () => void
}

/** 极简插件协议：仅 1 个入口 + 返回值清理 */
export interface LayerPlugin {
  name?: string
  setup: (handle: LayerHandle) => (() => void) | void
}
```

设计要点：

1. **单入口协议**：插件只实现 `setup(handle)`，返回可选的清理函数，不再平铺多个生命周期钩子；未来扩展可订阅事件只需向 `LayerHandleEvents` 增量追加。
2. **命名空间隔离**：`LayerInstance` 本身就是公开 API，通过 `handle.instance` 直接访问；`handle` 自身只承载插件侧能力（当前仅 `on`，未来可独立演进而不与 `LayerInstance` 的属性/方法冲突）。
3. **断链防泄漏**：`handle.instance` 底层由 `shallowRef<LayerInstance | null>` 承载，销毁时置为 `null`。插件集合只需持有 `handle`、实时通过 `handle.instance?.xxx` 访问，即使漏写清理，底层实例与 DOM 也能正常 GC。
4. **清理对称**：`setup` 返回的清理函数在弹层销毁（手动 `unmount()` 或 Host 组件卸载触发 `dispose()`）时由框架自动**逆序执行**。

### 3. 核心断链闭环与事件语义（伪代码草案）

```ts
function createLayerInstance({ create, use }) {
  // 1. 构建原始实例
  const instance: LayerInstance = { /* open, close, unmount, visible... */ }

  // 2. 创建句柄（shallowRef 承载引用，兼顾断链、响应式与 Vue 2.7 兼容）
  const alive = shallowRef<LayerInstance | null>(instance)
  const listeners = {
    open: new Set<LayerHandleEvents['open']>(),
    close: new Set<LayerHandleEvents['close']>(),
  }

  const handle: LayerHandle = {
    get instance() {
      return alive.value
    },
    on(event, fn) {
      if (!alive.value) return () => {}
      listeners[event].add(fn as never)
      return () => listeners[event].delete(fn as never)
    },
  }

  // 3. 运行插件并收集清理函数
  const cleanups: Array<() => void> = []
  for (const plugin of create.value.plugins ?? []) {
    const cleanup = plugin.setup(handle)
    if (typeof cleanup === 'function') cleanups.push(cleanup)
  }

  // 4. 彻底销毁时三步断链
  const dispose = () => {
    if (!alive.value) return
    close({ source: 'unmount' })
    app.unmount()

    alive.value = null // ① 断链：释放内部 instance / store / DOM，确保正常 GC
    listeners.open.clear() // ② 清空所有事件监听闭包
    listeners.close.clear()
    cleanups.reverse().forEach((fn) => fn()) // ③ 自动逆序执行插件返回的清理函数
    cleanups.length = 0
  }

  return instance
}
```

事件触发边界约定（待确认）：

- **`open` / `close` 按状态跃迁 1:1 配对**：仅在 `visible` 发生 `false → true` 时派发 `open`，仅在 `true → false` 时派发 `close`；打开态重复调用 `open(newConfig)` 或已关闭态重复调用 `close()` 不重复派发事件。
- **打开态直接 `unmount()` 的顺序**：先派发 `close`（`source: 'unmount'`），再卸载 portal、断链并逆序执行 `cleanups`；已关闭态调用 `unmount()` 不再派发 `close`，仅执行断链与 `cleanups`。
- **异常隔离**：`plugin.setup`、事件监听器、`cleanup` 均为同步执行，单插件抛错应捕获并 `warn`，不阻断关闭流程与其他插件执行。

### 4. 能力边界：插件 vs `adapter` vs 外层高阶封装

结合市面上命令式弹窗工具的典型需求（特别是“**最大并发数量控制**”，如最多同时打开 10 个弹窗），将扩展能力按职责清晰分层，避免把插件膨胀为沉重的 AOP / 中间件框架：

| 层次 | 定位 | 典型能力 |
|---|---|---|
| **Core** | 单实例声明、合并、渲染、开闭与 `confirm` 状态机 | `open` / `confirm` / `close` / `unmount` / `clone` / `bindHost` |
| **`adapter`** | 纯同步配置变换，无副作用 | 统一样式/属性改写、按条件替换容器组件 |
| **Plugin（`setup(handle)`）** | **实例生命周期观测 + 安全全局管控**（旁路不拦截） | `closeAll` / `unmountAll`、路由切换自动关闭、弹窗栈追踪、`body` 滚动锁计数、埋点/耗时日志、**淘汰型并发上限（FIFO 挤出最旧弹窗）**、**互斥弹窗组** |
| **外层高阶封装 / 调度器**（如 `createLayerQueue`、`withLayerLimit`） | **调用拦截、异步调度与实例方法扩展** | **拒绝型并发上限（Drop）**、**排队型并发上限（Queue / 串行弹窗）**、按 key 单例去重、打开前鉴权闸门、给实例新增业务方法（保留完整 TS 类型推导） |

关于**最大并发数量控制**的 3 种策略归属：

1. **淘汰型（FIFO 挤出 / 互斥替换）**：第 11 个打开时自动 `oldest.instance?.close()`。无需拦截 `open`，直接用 `LayerPlugin` 实现。
2. **拒绝型（Drop）**：超限时阻止打开，且 `confirm()` 必须 `reject` 明确错误码（否则调用方 `await` 永久挂起）。涉及拦截调用与新增错误契约，归外层封装而非旁路插件。
3. **排队型（Queue / 串行弹窗）**：超限时暂存 `open(config)` / `confirm(config)` 参数并在前序关闭后重放。涉及异步调度与中间态，归独立调度器，避免污染 `LayerInstance` 的同步开闭状态机（与 ADR 0010 原则一致）。

> 另：像“跨 UI 库动态 `z-index` 递增”这类同时需要生命周期与配置注入的能力，v1 暂不引入；得益于 `handle` 与 `instance` 命名空间隔离，未来若成刚需可在 `handle` 上增量扩展，不影响现有契约。

### 5. 设计红线与约束

1. **零命名冲突**：`LayerPlugin` 仅占用 `setup` 一词，控制器对象可直接混入 `LayerPlugin` 并暴露自身方法（如 `closeAll`、`active`）。
2. **旁路不拦截（不 veto）**：`handle.on` 监听器与 `cleanup` 的返回值被忽略，不能阻止或延迟打开/关闭，与 ADR 0010 保持一致。
3. **不暴露内部实现**：只暴露公开的 `LayerInstance`（经由可断链的 `handle.instance`），不暴露 `store`、`LayerView` 或 VNode。
4. **与 `adapter` 正交**：`adapter` 只改配置不做副作用；插件只做旁路副作用不改配置。二者不合并。
5. **默认不接入**：不提供应用级默认插件（不采用方案 C）。未挂载插件的工厂不受任何管控。

### 6. 官方内置插件草案

#### 全局管控插件：`createLayerManager()`

```ts
export function createLayerManager() {
  // 注：Vue 2.7 不支持响应式 Set，正式实现需用跨版本响应式结构（如 shallowRef / version signal）
  const handles = shallowReactive(new Set<LayerHandle>())

  const plugin: LayerPlugin = {
    name: 'layer-manager',
    setup(handle) {
      handles.add(handle)
      // 返回清理函数：弹层 unmount 或宿主组件卸载时自动移除
      return () => handles.delete(handle)
    },
  }

  return Object.assign(plugin, {
    closeAll: () => [...handles].forEach((h) => h.instance?.close()),
    unmountAll: () => [...handles].forEach((h) => h.instance?.unmount()),
    get active() {
      return [...handles].filter((h) => h.instance?.visible)
    },
  })
}
```

使用方式：

```ts
const layerManager = createLayerManager()

export const useDialog = createLayer(ElDialog, {
  plugins: [layerManager],
})

layerManager.closeAll()   // 关闭所有受管实例（快照遍历，避免关闭期间新开弹窗干扰）
layerManager.unmountAll() // 彻底卸载（含已关闭但 portal 仍存活的实例；适用测试清理、微前端卸载）
layerManager.active       // 当前打开中的句柄列表（只读 getter，对齐 ADR 0006）
```

#### 开发日志插件：`createLayerLogger()`

```ts
export function createLayerLogger(): LayerPlugin {
  return {
    name: 'layer-logger',
    setup(handle) {
      let startTime = 0 // 独立会话闭包状态，天然零泄漏

      handle.on('open', () => {
        startTime = performance.now()
        console.log('[vue-layerx] open')
      })

      handle.on('close', (payload) => {
        const duration = startTime
          ? `${(performance.now() - startTime).toFixed(1)}ms`
          : '-'
        console.log(
          `[vue-layerx] close (${payload.source}) 耗时: ${duration}`,
          payload,
        )
      })

      return () => console.log('[vue-layerx] unmount')
    },
  }
}
```

---

## 后果

- 新增扩展点协议极简（`setup(handle)` + `handle.instance` / `handle.on`），core 改动面集中在 `createLayer` 与 `createLayerInstance`。
- `handle` 与 `instance` 命名空间完全解耦，未来插件能力增量演进不会与 `LayerInstance` 冲突。
- 只要插件遵循「只存 `handle`，实时通过 `handle.instance?.xxx` 访问」的范式，即使漏写清理函数，底层实例与 DOM 也能在 `unmount` 后正常 GC；对于**未绑定宿主组件**（在 `setup` 外创建）且从不调用 `unmount()` / `unmountAll()` 的实例，轻量 `handle` 仍会留在 manager 集合中，文档需明确提示。
- 全局管控不是“真全局”，而是“同一 manager 下的全局”；文档需明确说明未挂载就不受控。
- 调度类需求（排队/拒开型并发限制、按 key 单例、扩展实例方法）留在外层高阶封装，core 与插件体系均保持轻量。

---

## 待定项

1. **`unmount()` 后是否允许再次 `open()`**：现有 `createLayerApp` 在 `unmount()` 后若再次 `open()` 仍可重新挂载；若 `dispose()` 永久将 `alive.value = null`（使 `handle.instance === null` 成为单向终态），需确认 `LayerInstance.unmount()` 是否同步收紧为不可逆终态（之后再调 `open()` 忽略或 `warn`），避免实例复活后脱离插件管控。
2. **Vue 2.7 响应式兼容（ADR 0008）**：上方 `createLayerManager` 伪代码中的 `shallowReactive(new Set())` 仅在 Vue 3 下可追踪 `.add()` / `.delete()`，Vue 2.7 不支持响应式 `Set`；正式实现需改用 `shallowRef<LayerHandle[]>([])` 或 `Set` + 响应式版本号，保证 `manager.active` 在 Vue 2.7 / Vue 3 行为一致。
3. **`LayerClosePayload` 公开类型定稿**：`src/types/confirm.ts` 中 `LayerClosePayload` 当前标注为内部类型且 `source` 为可选；暴露给 `handle.on('close', ...)` 前，需明确是否将其提升并收紧为公开只读类型（如 `source` 必填、`args` 规范化为数组）。
4. **`closeAll` 的 `source`**：`handle.instance?.close()` 默认走 `instance.close()`（`source: 'instance'`）。是否需要区分“被全局关闭”与“单实例关闭”（例如新增 `manager` 或允许 `closeAll` 标识来源），待讨论。
5. **`create` 层 `plugins` 的响应式与 `use` 层支持**：`createLayer` 的 `config` 支持 `MaybeRefOrGetter`，但 `plugins` 倾向仅在实例创建时读取快照、不支持动态热插拔；`use` 层单独追加插件尚无明确场景，暂不支持。
6. **异常隔离与执行顺序**：多个插件按数组顺序执行 `setup` 与事件监听器、逆序执行 `cleanup`；单个插件抛错时倾向 `try/catch` + `warn` 后继续，确保不阻塞弹窗开闭与其他插件清理。
7. **官方内置插件范围与包体积**：`createLayerManager` 与 `createLayerLogger` 是否均从主入口导出（依赖 tree-shaking），或 `createLayerLogger` 仅作为文档示例 / 独立子入口提供。

---

## 决策记录

| 项 | 结论（提议） |
|----|------|
| 全局管控形式 | 插件体系 + 显式挂载（方案 B） |
| 默认全局接入 | 不做（方案 C 暂不采纳） |
| 插件协议形态 | 单入口 `setup(handle)` + 返回值逆序清理（协议 II） |
| `LayerHandle` 形态 | `readonly instance: LayerInstance \| null`（`shallowRef` 断链）+ `on`，与实例命名空间隔离（形态 B） |
| 钩子能否阻止打开/关闭 | 不能，旁路只通知、异常隔离（与 ADR 0010 一致） |
| 并发控制边界 | 淘汰型（FIFO / 互斥）归插件；拒绝型（Drop）/ 排队型（Queue）归外层高阶封装或调度器 |
| `adapter` 与插件 | 正交分工：adapter 改配置，插件做副作用，不合并 |
| 当前状态 | Proposed（待讨论，未实现） |
