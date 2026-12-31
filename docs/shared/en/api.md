## API

### createLayer

Creates a dedicated composable (i.e. `useLayer`, such as `useDialog`) from a layer container component.

```ts
function createLayer(Container, config?): LayerHook
```

#### createLayer parameters

| Name | Description | Type | Default |
| --- | --- | --- | --- |
| `Container` | Layer container component; must support toggling visibility via `v-model`; may also be a registered component name (see note below) | `Component \| string` | — |
| `config` | Default container config; supports ref / getter / computed. See [LayerConfigCreate](#layerconfigcreate) | `MaybeRefOrGetter<LayerConfigCreate>` | `{}` |

#### createLayer return value

Returns a `LayerHook`, i.e. [useLayer](#uselayer) below. Use `LayerHook<PropsOf<typeof ElDialog>>` to annotate the exported type explicitly.

### useLayer

The return value of `createLayer` (such as `useDialog`); creates a layer instance from a content component.
- When called inside `setup`, it automatically inherits the call-site context, and the layer is unmounted along with the host component;
- When called outside `setup` (e.g. as a module-level singleton), you can later call `instance.bindHost()` inside some component's `setup` to bind that component's context.

```ts
function useLayer(Content?, config?): LayerInstance
```

#### useLayer parameters

| Name | Description | Type | Default |
| --- | --- | --- | --- |
| `Content` | Layer content component; may be omitted and specified later via `open({ component })`; may also be a registered component name or a `defineAsyncComponent` | `Component \| string` | — |
| `config` | Default instance config; supports ref / getter / computed. See [LayerConfigUse](#layerconfiguse) | `MaybeRefOrGetter<LayerConfigUse>` | `{}` |

> A string component name resolves the same way as writing `<Xxx>` in the call-site template (local registration + globals on the bound **Host**; Pascal / camel / kebab). Without a Host (`bindHost()` not yet called), globals from `app.component(...)` are unavailable. Unregistered names render as element tags. Local registrations do not enter component resolution inside the container / content; global registrations do. The same applies to `createLayer`'s `Container` and any config `component` field.

#### useLayer return value

Returns a layer instance. See [LayerInstance](#layerinstance).

### defineLayer

Called synchronously in the content component's `setup` to configure how the content behaves inside a layer. The config only takes effect when the component is used as layer content (including `defineAsyncComponent` inners). Top-level fields refer to the **container**; content-side config (such as `closeOn`) goes inside `content`.

```ts
function defineLayer(config?): LayerDefine
```

#### defineLayer parameters

| Name | Description | Type | Default |
| --- | --- | --- | --- |
| `config` | Layer config; supports ref / getter / computed. See [LayerConfigContainer](#layerconfigcontainer) | `MaybeRefOrGetter<LayerConfigContainer>` | `{}` |

#### defineLayer return value

Returns a `LayerDefine`:

| Property | Description | Type |
| --- | --- | --- |
| `exists` | Whether a layer container exists for the current component | `boolean` |

> The return value is used as `:to` for `LayerTemplate`; it does not provide `open` / `close`

### LayerInstance

The layer instance returned by `useLayer` / `clone`.

#### LayerInstance properties

| Property | Description | Type |
| --- | --- | --- |
| `visible` | Whether the layer is open; read-only | `boolean` |
| `confirming` | Whether a `confirm` / `$confirm` session is pending; read-only. When `true`, `open` / `$open` are ignored and `confirm` / `$confirm` reject with `busy` | `boolean` |
| `content` | The content component instance while open, otherwise `null`; read-only. While an async component loads, it is `null` (or the `loadingComponent` instance when one is shown) | `ComponentPublicInstance \| null` |
| `container` | The container component instance while open, otherwise `null`; read-only | `ComponentPublicInstance \| null` |

> All properties above are reactive getters (not `Ref`s). Use them directly in templates or `computed`, or `watch` them via a getter: `watch(() => dialog.visible, (visible) => ...)`

#### LayerInstance methods

| Method | Description | Type |
| --- | --- | --- |
| `$open` | Opens the layer and passes content props; `$open(props)` ≡ `open({ props })` | `(props?: LayerPropsInput) => void` |
| `open` | Opens the layer (config is a plain-object snapshot, not reactive); calling again while open fully replaces the previous open config; ignored while a `confirm` is pending. `config` fields match `useLayer`'s config, plus `component` | `(config?: LayerConfigContent) => void` |
| `$confirm` | Promise-style open; `$confirm(props)` ≡ `confirm({ props })` | `(props?: LayerPropsInput) => Promise<LayerConfirmResult>` |
| `confirm` | Promise-style open; resolves when closed with `confirmed: true`, otherwise rejects with `LayerConfirmError`; rejects with `busy` if already open or confirming. See [LayerConfirmResult](#layerconfirmresult), [LayerConfirmError](#layerconfirmerror) | `(config?: LayerConfigContent) => Promise<LayerConfirmResult>` |
| `close` | Closes the layer; `confirmed` decides the `confirm` result and `args` are the carried arguments. See [LayerCloseOptions](#layercloseoptions) | `(options?: LayerCloseOptions) => void` |
| `unmount` | Unmounts the layer DOM without clearing the Host binding; a pending `confirm` is rejected | `() => void` |
| `clone` | Creates a new instance from the current one: shares the `createLayer` config (including create-tier `ref`), inherits the `useLayer` config excluding use-tier `props.ref`, and merges `config`; does **not** inherit `<LayerTemplate :to>` slots from the source; `config` may be reactive | `(config?: MaybeRefOrGetter<LayerConfigContent>) => LayerInstance` |
| `bindHost` | Binds the instance to the component whose `setup` is currently running, inheriting its provide, `$router`, and other context; intended for module-level singletons. `useLayer` / `clone` bind automatically when called inside `setup`; binding the same component again has no side effects | `() => void` |

### LayerTemplate

Delivers named slots to the layer container or content via templates.

#### LayerTemplate props

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `to` | Delivery target (required): a layer instance at the call site, or the return value of `defineLayer()` inside a content component | `LayerInstance \| LayerDefine` | — |
| `name` | Target slot name (required) | `string` | — |
| `container` | Only valid when `to` is a layer instance; delivers to the container instead of the content | `boolean` | `false` |
| `visible-outside` | Render outside the layer: still renders when the content component is used as a regular component (not inside a layer); ignored inside a layer or when `to` is a layer instance | `boolean` | `false` |

#### LayerTemplate slots

| Slot | Description | Scoped props |
| --- | --- | --- |
| `default` | The delivered content | The target slot's scoped props |

#### LayerTemplate delivery targets

| Usage | Target |
| --- | --- |
| Call site `:to="dialog"` | Same-named slot of the content component |
| Call site `:to="dialog" container` | Same-named slot of the container component |
| Inside content component `:to="layer"` | Same-named slot of the container component |

### LayerNoContainer

A transparent container: when used as the container component, it renders no wrapper and only renders the content component. Intended for content components that ship their own dialog UI (such as `UserDialog`); see [Progressive migration](#progressive-migration) for an example.

| Where | Usage | Best for |
| --- | --- | --- |
| Container component, global | `createLayer(LayerNoContainer)` | Many components of this kind; use a dedicated composable for all of them |
| Inside the content component | `defineLayer({ component: LayerNoContainer })` | Transparent to callers; used like a regular content component |
| A specific layer instance | `useDialog(C, { container: { component: LayerNoContainer } })` | One-off cases |
| A specific open call | `open({ container: { component: LayerNoContainer } })` | A single open |

After switching to `LayerNoContainer`:

- Container props (including the visibility `model` and the default props from `createLayer`) are merged into the content component's props, with content props taking precedence on conflicts. The inner dialog's visibility field must share the `model` name; otherwise align them via the `model` config, e.g. `defineLayer({ component: LayerNoContainer, model: 'visible' })`;
- With no outer container to host them, container slots (`slots` and `LayerTemplate`s delivered to the container) are not rendered; slots the caller delivers to the content component are unaffected;
- When specified in `defineLayer`, since `defineLayer` takes effect during setup, opening first renders the container already determined by outer config and then switches to `LayerNoContainer` (unnoticeable in most cases)

### createLayerLink

Reads the container-side config declared by a content component: the content component declares it (container props / slots) via `defineLayer` / `LayerTemplate` as usual; without opening a layer, components under the same link can read that config, or use `LinkContainer` to render the container component with it. A link only uses the container props / slots; `component` / `model` are ignored (the container component is `:as` on `LinkContainer`). One link maps to one content root; create one per business instance. Only the config declared by the currently active `LinkContent` is in effect at a time: when a `KeepAlive`-cached content deactivates, the link clears its current config (`LinkSlot` falls back to its default slot, `getLinkProp` to its default value, `getLink()` returns empty `props` / `slots`), and activating it again restores that content's own `defineLayer` / `LayerTemplate` declarations.

```ts
function createLayerLink(): LayerLink
```

#### createLayerLink return value

| Name | Description | Type |
| --- | --- | --- |
| `LinkContent` | Content shell: `:as` is a content component or a registered component name; Vue 3 also accepts a VNode (e.g. the `Component` from a `RouterView` slot); renders the content component and exposes the container-side config it declares to other components under the same link | `Component` |
| `LinkContainer` | Container shell: `:as` is a container component or a registered component name; Vue 3 also accepts a VNode; renders `:as` with the container props / slots declared by the content component, with local attrs / slots of the same name overriding them | `Component` |
| `LinkSlot` | Renders the named container slot declared by the content component for `name`; falls back to its own `default` slot when nothing is declared | `Component` |
| `getLinkProp` | Reads a container prop declared by the content component by `name`; `getLinkProp(name, default)` returns `default` only when the prop is `undefined` (`null` is returned as-is) | `(name, default?) => value` |
| `getLink` | Reads all container `props` and `slots` declared by the content component; both are empty objects when nothing is declared, with no default fallback (use `getLinkProp` / `LinkSlot` for defaults). Read `getLink().props` / `.slots` directly to stay reactive; destructuring only yields a one-shot snapshot | `() => LinkData` |

> `LinkContent` does not need to be nested with the components using the config: `LinkSlot` / `getLinkProp` / `getLink` can read it anywhere under the same link; `LinkContainer` is just an optional rendering shell.

### Types

#### LayerConfigCreate

Config for `createLayer`.

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| `props` | Props passed to the container component, typed from `Container`; may include `ref` | `LayerPropsInput` | — |
| `slots` | Slots delivered to the container component | `Record<string, (props?) => VNode \| VNode[] \| null>` | — |
| `model` | The `v-model` prop name the container uses to control visibility | `string` | Vue 3: `'modelValue'`; Vue 2.7: `'value'` |
| `content` | Default content-side config; may include `component` (string name allowed) / `props` / `slots` / `closeOn` | `object` | — |
| `adapter` | Makes final changes to the config after merging and before rendering | `LayerAdapter`, i.e. `(fragment: LayerConfigFragmentAdapted) => LayerConfigFragmentAdapted` (`container.component` is required) | — |

> `LayerConfigCreate` has no top-level `component` (it is given by `Container`)

#### LayerConfigUse

Config for `useLayer`.

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| `props` | Props passed to the content component, typed from `Content`; may include `ref` | `LayerPropsInput` | — |
| `slots` | Slots delivered to the content component | `Record<string, (props?) => VNode \| VNode[] \| null>` | — |
| `closeOn` | Which content component events close the layer. See [CloseOnRaw](#closeonraw) | `CloseOnRaw` | — |
| `container` | Container-side config; may include `component` (string name allowed) / `props` / `slots` / `model`; `props` is typed from `Container` | `object` | — |

> `LayerConfigUse` has no top-level `component` (it is given by `Content`)

#### LayerConfigContainer

Config for `defineLayer`.

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| `component` | Replaces the container component, e.g. `LayerNoContainer`; may also be a registered component name | `Component \| string` | — |
| `props` | Props passed to the container component | `object` | — |
| `slots` | Slots delivered to the container component | `Record<string, (props?) => VNode \| VNode[] \| null>` | — |
| `model` | The `v-model` prop name the container uses to control visibility | `string` | — |
| `content` | Content-side config; may include `props` / `slots` / `closeOn` | `object` | — |

#### CloseOnRaw

`closeOn` consists of rules, each with three properties:

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| `event` | Which content component event to listen to | `string` | — |
| `when` | When to close: `'always'` always closes; `'none'` never closes (used to remove a same-named rule from lower-priority config); a function receives the event arguments and closes when it returns `true` | `'always' \| 'none' \| (...args) => boolean` | — |
| `confirmed` | Whether closing counts as confirmation: when `true`, `confirm()` resolves, otherwise it rejects; always `false` when `when` is `'none'` | `boolean` | `false` |

The full rule each shorthand is equivalent to:

| Shorthand | Equivalent to |
| --- | --- |
| `['ok']` | `{ event: 'ok', when: 'always', confirmed: false }` |
| `[{ event: 'ok', when, confirmed }]` | Used as-is; `when` is required |
| `{ ok: true }` / `{ ok: 'always' }` | `{ event: 'ok', when: 'always', confirmed: false }` |
| `{ ok: false }` / `{ ok: 'none' }` | `{ event: 'ok', when: 'none', confirmed: false }` |
| `{ ok: (...args) => boolean }` | `{ event: 'ok', when: fn, confirmed: false }` |
| `{ ok: { when, confirmed } }` | `{ event: 'ok', when, confirmed }`; `when` is required |

> Strings in an array are always event names; `['none']` listens to an event named `none`

`closeOn` from multiple places is merged by event name:
- Rules with different event names are all kept;
- A rule with the same event name is fully replaced by the higher-priority one
- If the replacing rule's `when` is `'none'`, the event is removed.

```ts
// Lower priority (e.g. defined in `defineLayer`)
{ ok: { when: 'always', confirmed: true }, cancel: true }
// Higher priority (e.g. defined in `useLayer`)
{ ok: (value) => !!value, cancel: false, close: true }
// Result: ok is fully replaced (confirmed falls back to false); cancel is removed; close is added
{ ok: { when: (value) => !!value, confirmed: false }, close: { when: 'always', confirmed: false } }
```

#### LayerCloseOptions

Options for `close`.

| Property | Description | Type | Default |
| --- | --- | --- | --- |
| `confirmed` | When `true`, a pending `confirm` resolves; otherwise it rejects | `boolean` | — |
| `args` | Arguments carried on close, written to `LayerConfirmResult.args` | `unknown[]` | `[]` |

#### LayerConfirmResult

The value `confirm` / `$confirm` resolves with; also `LayerConfirmError.result`.

| Property | Description | Type |
| --- | --- | --- |
| `source` | Where the close came from | `'content' \| 'container' \| 'instance' \| 'unmount'` |
| `event` | The event name that triggered the close; absent for manual `close` / `unmount` | `string` |
| `args` | The list of arguments carried on close | `unknown[]` |
| `data` | Same as `args[0]` | `unknown` |

#### LayerConfirmError

The error `confirm` / `$confirm` rejects with; import it from `vue-layerx` for `instanceof` checks.

| Property | Description | Type |
| --- | --- | --- |
| `code` | `close`: not closed with `confirmed: true`; `busy`: the layer is already open or confirming | `'close' \| 'busy'` |
| `message` | Error message | `string` |
| `result` | Close result; only present when `code` is `'close'` | `LayerConfirmResult` |

See the [docs]({{docsUrl}}/en/guide/reference/api) for more details.
