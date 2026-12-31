# Testing Guide

## Structure

Tests follow a two-tier layout:

| Tier | Location | Purpose |
|------|----------|---------|
| Unit | `src/**/__test__/*.{test,test-d}.ts` | Internal modules + type helpers (source); Element Plus type regressions |
| Integration (Vue 3) | `tests-vue3/integration/*.test.ts` + `typecheck/*.test-d.ts` | Public API as installed consumer of **`dist`** (runtime + types) |
| Integration (Vue 2.7) | `tests-vue2/integration/*.test.ts` + `typecheck/*.test-d.ts` | Public-API critical-path gate against **`dist`**（不与 vue3 全量对等；共享逻辑靠 unit + vue3） |

Root `tests/` holds unit-only helpers:

```
tests/
  setup.ts                 # global afterEach (DOM cleanup)
  helpers/dom.ts           # withoutDom, clearBody, flushPromises (no library imports)
  fixtures/components.ts   # thin unit fixtures (may import @/ source)

tests-vue3/                # workspace; vue@3 + vue-layerx: workspace:*
  integration/             # runtime against dist
  typecheck/               # .test-d.ts against published .d.ts
tests-vue2/                # workspace; vue@2.7 + vue-layerx: workspace:*
  integration/             # critical-path runtime
  typecheck/               # light .test-d.ts smoke
```

Do **not** share fixtures/helpers that import the library across unit / vue3 / vue2 (src vs dist, or Vue major mismatch). Pure DOM helpers may be duplicated.

Components used by more than one case in the same suite are single-file components compiled by that suite's Vitest plugin (`@vitejs/plugin-vue` in `tests-vue3`, `@vitejs/plugin-vue2` in `tests-vue2`). Name the component after the condition those cases share. `tests-vue2` and `tests-vue3` do not import each other's `.vue` files. Hosts that only call `bindHost()` stay `h()`.

## Import Rules

| Tier | Allowed imports |
|------|-----------------|
| `tests-vue3/` | `vue-layerx` (values + types), local helpers/fixtures, `vue@3`, `@vue/test-utils@2` |
| `tests-vue2/` | `vue-layerx`, local helpers/fixtures, `vue@2.7`（原生挂载；无 VTU） |
| `src/**/__test__/` | The module under test, internals, `@tests/*`, `vue@3`, `@vue/test-utils@2` |

Public API **type** cases (`.test-d.ts`) that import `vue-layerx` belong in `tests-vue3/typecheck` / `tests-vue2/typecheck`. Unit typecheck keeps helpers that need non-exported types (`LooseProps`) or root-only deps (`element-plus`).

Dist-gate configs must not alias `vue-layerx` / `@` to repository `src/`. Coverage-only configs (`vitest.vue3-coverage.config.ts`, `vitest.vue2-coverage.config.ts`) may alias for src attribution. If a scenario needs an internal API, it belongs in unit tests.

## Integration Tests — User Perspective

Integration files map to **public API exports**. Use nested `describe` blocks for usage perspectives within an API.

Run integration only after a fresh build:

```bash
pnpm test:unit                # unit (source；短名 test)
pnpm build
pnpm test:integration:vue3    # tests-vue3 → dist（短名 test:integration）
pnpm test:integration:vue3vapor  # tests-vue3vapor → dist（Vue 3.6 Vapor）
pnpm test:integration:all     # 内嵌 build，再并行 vue3 + vue3vapor + vue2
```

### Content author

| File | API | describe 划分 |
|------|-----|--------------|
| `define-layer.test.ts` | `defineLayer` | `definition` / `async and transparent HOC` / `in layer context` / `when config does not register` / `misuse` |
| `layer-template.test.ts` | `LayerTemplate` | `to defineLayer` / `to LayerInstance` / `mixed usage` / `edge cases` |
| `create-layer-link.test.ts` | `createLayerLink` | `LinkContent` / `LinkContainer` / `template content projection` / `string component names` / `LinkSlot` / `define projection lifecycle` / `keep-alive projection lifecycle` |

### Caller (LayerInstance)

| File | API | describe 划分 |
|------|-----|--------------|
| `create-layer.test.ts` | `createLayer` | `factory` / `create tier defaults` / `adapter` |
| `use-layer.test.ts` | `useLayer` / `LayerInstance` | `open and close` / `closeOn` / `instance refs` |
| `layer-config.test.ts` | config merge（props / model / slots / component / ref / clone defaults） | `partial merge` / `config shape` / `container model` / … |
| `layer-config.priority.test.ts` | config merge 优先级矩阵 | `PROPS_MERGE_CASES` / `CLONE_PROPS_CASES` / slot merge cases |
| `layer-config.close-on.test.ts` | `closeOn` 用法与行为 | `declaration sites` / `array sugar` / `record sugar` / `when` / `unlisted events` / `confirmed` / `cross-tier patch` / `with props.onXxx` / `invalid closeOn` |
| `use-layer.host.test.ts` | `LayerInstance.bindHost` | `provide and inject` / `bindHost` / `keep-alive host contract` |
| `use-layer.clone.test.ts` | `LayerInstance.clone` | `parallel instances` / `independent defaults` / `cleanup` / `bindHost` / `instance refs` |

### Environment

| File | API | describe 划分 |
|------|-----|--------------|
| `ssr.test.ts` | SSR 约束 | 平铺场景 |

### Vue 2.7 (`tests-vue2/integration`)

Same public-API file names as vue3 where covered; suite is a **public-API critical-path gate**, not full parity with vue3:

| File | Covers |
|------|--------|
| `entry-smoke.test.ts` | D0.19 published entry under Vue 2.7 |
| `use-layer.test.ts` | open / close / model / remount / outside setup |
| `use-layer.confirm.test.ts` | `$confirm` / `confirm` resolve & reject |
| `use-layer.host.test.ts` | Host `provide` / `inject` / `keep-alive` host contract |
| `layer-config.close-on.test.ts` | `closeOn` happy path |
| `reactive-config.test.ts` | live content / container props while open |
| `define-layer.test.ts` | `defineLayer` on content root；async / 透明 HOC（ADR 0016） |
| `layer-template.test.ts` | `LayerTemplate` / slots / remount |
| `create-layer-link.test.ts` | `createLayerLink` 投影 / 本地覆盖 / `LinkSlot` / KeepAlive 投影 |
| `container-attrs.test.ts` | Vue 2 `$attrs` / `$listeners` passthrough |
| `layer-no-container.test.ts` | `LayerNoContainer` |
| `ssr.test.ts` | no-`document` mount skip |

### Decision guide — where to add a new integration case

```
Which public API are you testing?
│
├─ createLayer 工厂 / create tier 默认值     → create-layer.test.ts
├─ useLayer / open / close / remount / refs  → use-layer.test.ts
├─ config merge（open > use > define > create；use > use:template；define > define:template） → layer-config.test.ts
├─ config merge 优先级矩阵                     → layer-config.priority.test.ts
├─ closeOn 写法 / 关层与 confirm 结算行为      → layer-config.close-on.test.ts
├─ bindHost / inject 继承（普通 instance）   → use-layer.host.test.ts
├─ clone() 实例隔离 / 并行 / cleanup / bindHost / refs  → use-layer.clone.test.ts
├─ defineLayer                               → define-layer.test.ts
├─ createLayerLink                           → create-layer-link.test.ts
├─ LayerTemplate
│   ├─ :to="layer"（defineLayer 返回值）
│   │   ├─ in layer context              → layer-template.test.ts › to defineLayer › in layer context
│   │   └─ outside layer context         → … › outside layer context（visible-outside 仅在此生效）
│   ├─ :to="dialog"（LayerInstance）
│   │   ├─ into content slot             → layer-template.test.ts › to LayerInstance › into content slot
│   │   └─ into container slot           → … › into container slot（可覆盖 to defineLayer template）
│   ├─ 混合场景（跨 to 类型 / 多挂载点）  → layer-template.test.ts › mixed usage
│   └─ 边界情况                          → layer-template.test.ts › edge cases
└─ SSR                                       → ssr.test.ts
```

## Unit Tests — Module Perspective

Unit tests stay co-located with source. Group by exported function or module name.

| Scenario | Tier |
|----------|------|
| Config merge priority, fragment transforms | Unit (`config/`) |
| `createLayerInstance` SSR guards | Unit (`runtime/layer-instance`) |
| View mount/unmount, SSR guard in `createLayerApp` | Unit (`runtime/__test__/create-layer-app`) |
| `bindCloseOn`, `bindLayerTree`, container model | Unit (`config/`) |

`mount` is not the divider — unit tests may use `mount` when the module under test renders to DOM (e.g. `createLayerApp`).

The `api/` layer has no unit tests — it is thin glue; behavior is covered by integration (user view) and unit tests in `config/` / `runtime/` / `shared/` (maintainer view).

## Naming Conventions

### describe blocks

- Integration: one file per public API; top-level `describe` matches the export name, nested `describe` for usage perspectives (e.g. `LayerTemplate` › `to defineLayer` › `outside layer context`)
- Unit: match the exported function or module name, e.g. `bindCloseOn`, `mergeNode`
- Use nested `describe` for sub-scenarios within a file

### it blocks

Use **should … when …** format:

```ts
it('should close layer when use-tier closeOn event is emitted', () => { ... })
it('should pass empty flat slot props when Content is mounted on page with visible-outside', () => { ... })
```

## Vue version tracks

| Suite | Package | Follows |
|------|---------|---------|
| Vue 2.7 | `tests-vue2`, root `vue2` | npm `v2-latest` |
| Vue 3 | root `vue`, `tests-vue3` | npm `latest` (including 3.6+; non-vapor coverage stays here) |
| Vue 3 Vapor | `tests-vue3vapor` | newest `3.6.0-rc.*` until 3.6 is stable, then npm `latest` |

`.github/workflows/bump-vue.yml` checks these tracks weekly and opens a PR when a newer target exists. The PR is opened with `BUMP_VUE_TOKEN` so the existing CI workflow runs on it; merge stays manual. `pnpm bump:vue` does the same bump locally.

## Running Tests

```bash
pnpm test:unit                 # unit + typecheck（源码；短名 test）
pnpm test:unit:watch
pnpm typecheck                 # 仅库源码 tsc（test:unit 已包含）
pnpm build && pnpm test:integration:vue3   # Vue 3 dist 门禁（短名 test:integration）
pnpm build && pnpm test:integration:vue3vapor  # Vue 3.6 Vapor dist 门禁
pnpm build && pnpm test:integration:vue2   # Vue 2.7 dist 门禁
pnpm test:integration:all                  # 内嵌 build，再并行 vue3 + vue3vapor + vue2
pnpm test:ci                               # 与 CI 同：typecheck ∥ integration:all ∥ coverage:all

# Coverage（与 dist 门禁分离）
pnpm test:coverage:unit                    # → coverage/unit
pnpm test:coverage:integration:vue3        # vue3-alias → coverage/integration（短名 test:coverage:integration）
pnpm test:coverage:integration:vue2        # vue2-alias → coverage/integration-vue2
pnpm test:coverage:merge                   # → coverage/
pnpm test:coverage:all                     # 上面四步

# Docs site stats（CI 聚合 → Deploy 消费；本地可实测）
pnpm docs:stats                            # 实测 unit+vue3+vue3vapor+vue2 用例数、合并覆盖率、源码/测试 SLOC → docs/data/test-stats.json
pnpm docs:stats:aggregate                  # 仅读 reports/test-stats/*.json + coverage-summary，写出 test-stats.json（CI）
pnpm docs:stats:ensure                     # docs:dev / docs:build：有完整源则聚合；仅有 coverage 则刷新已有 JSON；否则保留或写占位
```

`docs:stats:ensure` 只做尽力刷新：聚合或刷新时遇到失败用例、无法读取的报告，会打印警告，保留已有的 `docs/data/test-stats.json`（没有可用文件则写占位），不会阻断 `docs:dev` / `docs:build`。`docs:stats` 和 `docs:stats:aggregate` 遇到同样情况仍会失败退出。

`test:coverage:merge` 在已有 `docs/data/test-stats.json` 时会自动走一遍 ensure，本地不必再手动 `docs:stats:aggregate`。

Coverage 的集成趟**不是**包消费验证：仅把 `vue-layerx` alias 到 `src/`（vue2 趟另钉 `vue@2.7`）以便 V8 记到源码。CI 经 `pnpm test:ci` 跑完整门禁（含 `test:coverage:all`），把合并后的 `coverage/lcov.info` 上传到 Codecov。合并脚本对合并结果卡关：statements、functions、lines 必须 100%，branches 必须不低于 97%。单趟 unit / alias 覆盖率不单独设这道门槛。

## Adding New Tests

1. Decide user perspective (caller vs content author) for integration; use module boundary for unit.
2. Integration: reuse a `.vue` fixture from the same suite (`tests-vue3/fixtures`, `tests-vue2/fixtures`, or `tests-vue3vapor/fixtures`) when another case already needs that condition. Unit: reuse `@tests/fixtures/components`.
3. Use the local `helpers/dom` for DOM cleanup, SSR stubs, and async flushing.
4. Name new cases with the **should … when …** pattern.
5. Group related cases with nested `describe` blocks rather than long flat lists.
