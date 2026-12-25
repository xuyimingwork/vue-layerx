import type {
  Component,
  ComponentPublicInstance,
  Ref,
  VNode,
} from 'vue'
import type {
  AnyComponent,
  LayerConfigContentOf,
  LayerConfigUseOf,
  LayerPropsInput,
  LooseProps,
  PropsOf,
} from './config-raw'
import type { LayerProps, LayerSlotRender } from './config'
import type { LayerCloseOptions, LayerConfirmResult } from './confirm'

/** Local shim — Vue 2.7 has no MaybeRefOrGetter in its public types. */
export type MaybeRefOrGetter<T> = T | Ref<T> | (() => T)

/**
 * Opaque setup host — Vue 3 internal instance / Vue 2.7 proxy.
 * Do not expose appContext or other platform internals to business code.
 */
export type LayerHost = object

/**
 * Returned by `defineLayer()`; pass as `LayerTemplate` `:to`.
 * Not a layer controller — no `open` / `close`.
 */
export interface LayerDefine {
  /**
   * Whether this content root has a live define host (a layer container or
   * `createLayerLink`'s `LinkContent`), so this define config takes effect.
   */
  readonly exists: boolean
}

/**
 * Layer instance from `useLayer` / `createLayer(…)(Content)`.
 * Generic params tighten content / container props on open paths.
 * Defaults stay loose (`Record<string, unknown>`) for unbound or uninferable components.
 *
 * @example
 * ```ts
 * const dialog = useDialog(UserForm)
 * dialog.$open({ userId: '1' })
 * dialog.open({ props: { userId: '1' }, container: { props: { title: 'Edit' } } })
 * await dialog.confirm({ props: { mode: 'delete' } })
 * dialog.close()
 * ```
 */
export interface LayerInstance<
  ContentProps = LooseProps,
  ContainerProps = LooseProps,
> {
  /**
   * Open with a plain config snapshot (not MaybeRefOrGetter).
   * Empty `open()` uses current instance defaults. Prefer `$open` for content props only.
   * Calling again while open fully replaces the previous open config; ignored while a
   * `confirm` / `$confirm` session is pending.
   */
  open: (config?: LayerConfigContentOf<ContentProps, ContainerProps>) => void
  /**
   * Sugar for content props only: `$open(props)` ≡ `open({ props })`.
   * No-arg ≡ `open()`. Does not accept LayerConfigContent (use `open` for container/slots/…).
   */
  $open: (props?: LayerPropsInput<ContentProps>) => void
  /**
   * Open as a confirm session. Resolves when closed with `confirmed: true`;
   * otherwise rejects with LayerConfirmError. Rejects with `busy` if already
   * open or confirming.
   */
  confirm: (
    config?: LayerConfigContentOf<ContentProps, ContainerProps>,
  ) => Promise<LayerConfirmResult>
  /**
   * Sugar for content props only: `$confirm(props)` ≡ `confirm({ props })`.
   * No-arg ≡ `confirm()`. Does not accept LayerConfigContent (use `confirm` for container/slots/…).
   */
  $confirm: (props?: LayerPropsInput<ContentProps>) => Promise<LayerConfirmResult>
  /**
   * Close the layer; `confirmed` decides the pending `confirm` result and
   * `args` are carried into `LayerConfirmResult.args`.
   */
  close: (options?: LayerCloseOptions) => void
  /**
   * Unmount this instance's portal DOM; does not clear the Host binding; a
   * pending `confirm` is rejected.
   */
  unmount: () => void
  /**
   * New instance sharing create-tier defaults (incl. create-tier refs);
   * inherits use-tier config without use-tier `props.ref`; does not inherit
   * `<LayerTemplate :to>` slots from the source. `config` merges as use-tier
   * (may be reactive). Auto-binds host when called inside setup.
   */
  clone: (
    config?: MaybeRefOrGetter<LayerConfigContentOf<ContentProps, ContainerProps>>,
  ) => LayerInstance<ContentProps, ContainerProps>
  /** Read-only getter; track via `dialog.visible` / `watch(() => dialog.visible)`. */
  readonly visible: boolean
  /**
   * Read-only getter: `true` while a `confirm` / `$confirm` session is pending.
   * Ordinary `open` leaves this `false`. When `true`, `open` / `$open` are ignored
   * and further `confirm` / `$confirm` reject with `busy`.
   * Track via `dialog.confirming` / `watch(() => dialog.confirming)`.
   */
  readonly confirming: boolean
  /** Read-only getter; open → content component instance, closed → `null`. Not a Vue Ref. */
  readonly content: ComponentPublicInstance | null
  /** Read-only getter; open → container component instance, closed → `null`. Not a Vue Ref. */
  readonly container: ComponentPublicInstance | null
  /**
   * Bind portal inherit context to current setup host.
   * Same-host re-call is a silent no-op; binding a different host or calling outside setup warns in dev.
   * `useLayer` / `clone` auto-bind during create (silent if no setup host).
   */
  bindHost: () => void
}

/**
 * Returned by `createLayer(Container)`; call with an optional Content component
 * to get a {@link LayerInstance}. Content props are inferred from `Content`.
 *
 * @example
 * ```ts
 * export const useDialog: LayerHook<PropsOf<typeof ElDialog>> = createLayer(ElDialog)
 * const dialog = useDialog(UserForm)
 * ```
 */
export interface LayerHook<ContainerProps = LooseProps> {
  (
    Content?: undefined,
    useConfig?: MaybeRefOrGetter<LayerConfigUseOf<LooseProps, ContainerProps>>,
  ): LayerInstance<LooseProps, ContainerProps>
  <Content extends AnyComponent>(
    Content: Content,
    useConfig?: MaybeRefOrGetter<
      LayerConfigUseOf<PropsOf<Content>, ContainerProps>
    >,
  ): LayerInstance<PropsOf<Content>, ContainerProps>
}

/**
 * Vue 3 `h` / `<component :is>` clone a VNode, so RouterView slot `Component` fits here.
 * Vue 2 `:as` can be the `RouterView` component itself.
 */
export type LinkAs = Component | string | VNode

/** `createLayerLink`'s `getLinkProp`: read a peeled container prop by name. */
export type LinkPropGetter = {
  <T>(name: string, defaultValue: T): T
  (name: string): unknown
}

/**
 * `createLayerLink`'s `getLink`: peeled container props + slots for the current
 * delivered config. Missing values are empty objects; no fallback / default value is
 * applied (`getLinkProp` / `LinkSlot` do that). Fields are read through getters,
 * so read them at the use site (template / render / computed); destructuring is
 * a one-shot snapshot.
 */
export interface LinkData {
  readonly props: Readonly<LayerProps>
  readonly slots: Readonly<Record<string, LayerSlotRender>>
}

/**
 * Returned by `createLayerLink()`.
 * One link ↔ one content root: `LinkContent` writes via `defineLayer` /
 * `LayerTemplate`; `LinkContainer` / `LinkSlot` / `getLinkProp` / `getLink`
 * read peeled container props + slots.
 *
 * @example
 * ```ts
 * const { LinkContainer, LinkContent, LinkSlot, getLinkProp, getLink } = createLayerLink()
 * ```
 */
export type LayerLink = {
  LinkContainer: Component
  LinkContent: Component
  LinkSlot: Component
  getLinkProp: LinkPropGetter
  getLink: () => LinkData
}
