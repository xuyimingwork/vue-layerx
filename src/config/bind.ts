import type { CloseOn, LayerConfigFragment, LayerProps } from '@/types/config'
import type { LayerBound } from '@/types/bound'
import type { LayerClosePayload } from '@/types/confirm'
import { DEFAULT_CONTAINER_MODEL, toModelUpdateProp } from '@/compat'

type AnyFn = (...args: unknown[]) => unknown
type CloseFn = (payload?: LayerClosePayload) => void

/** Call user handler (if any), then always run `after` in `finally`. */
function withFinally(fn: AnyFn | undefined, after: AnyFn): AnyFn {
  return (...args: unknown[]) => {
    try {
      fn?.(...args)
    } finally {
      after(...args)
    }
  }
}

/** `onUpdate:x` → `update:x`; `onInput` → `input` (strip `on`, lower first letter). */
function toEvent(flatProp: string): string {
  return flatProp[2]!.toLowerCase() + flatProp.slice(3)
}

export function bindContainerModel(
  containerProps: LayerProps,
  visible: boolean,
  model: string,
  close: (payload?: LayerClosePayload) => void,
): LayerProps {
  const key = toModelUpdateProp(model)
  const event = toEvent(key)
  return {
    ...containerProps,
    [model]: visible,
    [key]: withFinally(containerProps[key] as AnyFn, (...args) => {
      const value = args[0]
      if (value !== false && value !== undefined) return
      close({
        source: 'container',
        event,
        args,
      })
    }),
  }
}

export function bindCloseOn(
  contentProps: LayerProps,
  closeOn: CloseOn | undefined,
  close: (payload?: LayerClosePayload) => void,
): LayerProps {
  if (!closeOn || Object.keys(closeOn).length === 0) return contentProps
  const listeners: LayerProps = {}
  for (const [event, entry] of Object.entries(closeOn)) {
    if (entry.when === 'none') continue
    const key = `on${event.charAt(0).toUpperCase()}${event.slice(1)}`
    const { when, confirmed } = entry
    listeners[key] = withFinally(contentProps[key] as AnyFn, (...args) => {
      if (when !== 'always' && when(...args) !== true) return
      close({
        confirmed,
        source: 'content',
        event,
        args,
      })
    })
  }
  return { ...contentProps, ...listeners }
}

export function bindLayer(ctx: {
  fragment: LayerConfigFragment
  visible: boolean
  close: CloseFn
  /** Post-process container props after model bind. */
  toContainerProps: (props: LayerProps) => LayerProps
  /** Post-process content props after closeOn bind. */
  toContentProps: (props: LayerProps) => LayerProps
}): LayerBound {
  const { fragment, visible, close, toContainerProps, toContentProps } = ctx
  const container = fragment.container ?? {}
  const content = fragment.content ?? {}

  const containerComponent = container.component
  if (!containerComponent) return {}

  const contentComponent = content.component
  const model = container.model ?? DEFAULT_CONTAINER_MODEL

  const containerBound = {
    component: containerComponent,
    props: toContainerProps(
      bindContainerModel(container.props ?? {}, visible, model, close),
    ),
    slots: container.slots ?? {},
  }

  if (!contentComponent) return { container: containerBound }

  return {
    container: containerBound,
    content: {
      component: contentComponent,
      props: toContentProps(
        bindCloseOn(content.props ?? {}, content.closeOn, close),
      ),
      slots: content.slots ?? {},
    },
  }
}
