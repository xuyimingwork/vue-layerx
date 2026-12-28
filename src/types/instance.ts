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
 * `:as` value accepted by `LinkContent` / `LinkContainer`:
 * - a component (e.g. `ElDialog`, `RouterView`)
 * - a registered component name
 * - Vue 3: a VNode, e.g. the `Component` from a `RouterView` slot. The VNode is
 *   cloned so its props / ref / vnode hooks stay in place; link attrs override
 *   its props.
 * - Vue 2: pass `RouterView` itself; vue-router 3 forwards vnode data to the
 *   matched page, so `defineLayer()` still applies.
 */
export type LinkAs = Component | string | VNode

/**
 * Reads a container prop declared by the content component by name; the
 * two-argument form returns `defaultValue` when the prop is `undefined` (`null`
 * is returned as-is). See {@link LayerLink.getLinkProp}.
 */
export type LinkPropGetter = {
  <T>(name: string, defaultValue: T): T
  (name: string): unknown
}

/**
 * Container `props` and `slots` declared by the content component, as returned
 * by `getLink()`. Empty objects when nothing is declared; no fallback is applied
 * (`getLinkProp` / `LinkSlot` handle defaults). Both fields are getters — read
 * them at the use site (template / render / computed) to stay reactive;
 * destructuring is a one-shot snapshot.
 */
export interface LinkData {
  readonly props: Readonly<LayerProps>
  readonly slots: Readonly<Record<string, LayerSlotRender>>
}

/**
 * Returned by `createLayerLink()`.
 * One link ↔ one content root at a time: `LinkContent` renders the content and
 * exposes its `defineLayer` / `LayerTemplate` container-side config;
 * `LinkContainer`, `LinkSlot`, `getLinkProp` and `getLink` read that config.
 * Readers do not have to be nested under `LinkContent` (or exist at all —
 * `LinkContainer` is optional).
 *
 * @example
 * ```ts
 * const { LinkContainer, LinkContent, LinkSlot, getLinkProp, getLink } = createLayerLink()
 * ```
 */
export type LayerLink = {
  /**
   * Container shell. Renders `:as` (see {@link LinkAs}) with the container
   * props / slots declared by the active `LinkContent`. Attrs and slots passed
   * directly to `LinkContainer` override declared values of the same name.
   *
   * Optional: if the reader already renders its own markup, use `LinkSlot` /
   * `getLinkProp` / `getLink` instead. `LinkContainer` does not have to wrap
   * `LinkContent`.
   *
   * Template ref exposes `container`: the rendered inner `:as` instance.
   *
   * @example
   * ```vue
   * <LinkContainer :as="DetailLayout">
   *   <LinkContent :as="UserDetail" user-id="1" />
   * </LinkContainer>
   * ```
   */
  LinkContainer: Component

  /**
   * Content shell. Renders `:as` (see {@link LinkAs}); attributes passed to
   * `LinkContent` are forwarded to the `:as` component as props.
   * `defineLayer()` / `LayerTemplate` declarations made inside this content can
   * be read through this link. Renders nothing when `:as` is unset.
   *
   * Template ref exposes `content`: the rendered inner `:as` instance.
   *
   * @example
   * ```vue
   * <LinkContent :as="UserForm" :userId="id" />
   * ```
   */
  LinkContent: Component

  /**
   * Render a container slot declared by the content component by `name`
   * (required). Attributes passed to `LinkSlot` are forwarded to the declared
   * slot as slot props.
   *
   * Falls back to its own default slot only when no slot with that `name` is
   * declared; a declared slot that renders `null` still wins over the fallback.
   *
   * @example
   * ```vue
   * <LinkSlot name="actions" />
   * <LinkSlot name="actions"><button>Fallback</button></LinkSlot>
   * ```
   */
  LinkSlot: Component

  /**
   * Read a container prop declared by the content component by name; the
   * two-argument form returns the default when the prop is `undefined` (`null`
   * is preserved).
   *
   * Returns a plain value: read it in a template / render / computed to stay
   * reactive; reading it once at setup top level is a snapshot.
   *
   * @example
   * ```ts
   * const title = computed(() => getLinkProp('title', 'Untitled'))
   * ```
   */
  getLinkProp: LinkPropGetter

  /**
   * Read all container `props` and `slots` declared by the content component;
   * both are empty objects when nothing is declared, with no default fallback
   * (use `getLinkProp` / `LinkSlot` for defaults).
   *
   * Both fields are getters — read `getLink().props` / `.slots` at the use site
   * (template / render / computed) to stay reactive; destructuring is a
   * one-shot snapshot.
   *
   * @example
   * ```ts
   * const actionCount = computed(() => Object.keys(getLink().slots).length)
   * ```
   */
  getLink: () => LinkData
}
